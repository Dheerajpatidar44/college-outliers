import hmac
from collections import defaultdict
from datetime import timedelta

from fastapi import APIRouter, Cookie, Depends, Request, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_staff, get_current_student
from app.core.config import get_settings
from app.core.exceptions import AppError, ConflictError
from app.core.security import (
    clear_session_cookie,
    create_session,
    ensure_aware,
    generate_otp_code,
    hash_otp,
    normalize_whatsapp_number,
    revoke_session_by_token,
    set_session_cookie,
    utcnow,
    verify_password,
)
from app.db.session import get_db
from app.models.auth import StaffUser, User, WhatsAppOtp
from app.schemas.auth import (
    CompleteProfileRequest,
    GoogleLoginRequest,
    SendOtpRequest,
    SendOtpResponse,
    StaffLoginRequest,
    StaffMeOut,
    StudentMeOut,
    StudentProfileUpdateRequest,
    VerifyOtpRequest,
    VerifyOtpResponse,
)
from app.schemas.common import MessageResponse
from app.services.google_auth_service import verify_google_credential
from app.services.progress_service import serialize_student_me
from app.services.whatsapp_service import send_whatsapp_otp

router = APIRouter(prefix="/auth", tags=["auth"])

# Simple in-memory brute-force tracker for staff login (per IP + email)
_STAFF_LOGIN_FAILS: dict[str, list] = defaultdict(list)
_STAFF_MAX_FAILS = 5
_STAFF_LOCKOUT_WINDOW = timedelta(minutes=15)


@router.post("/student/google", response_model=StudentMeOut)
def student_google_login(
    payload: GoogleLoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> StudentMeOut:
    identity = verify_google_credential(payload.credential)
    now = utcnow()

    user = db.scalar(select(User).where(User.google_sub == identity.sub))
    if user is None:
        existing_email = db.scalar(select(User).where(User.email == identity.email))
        if existing_email is not None:
            existing_email.google_sub = identity.sub
            user = existing_email
        else:
            user = User(
                google_sub=identity.sub,
                email=identity.email,
                full_name=identity.full_name,
                avatar_url=identity.avatar_url,
                profile_completed=False,
                approval_status="incomplete",
                last_login_at=now,
            )
            db.add(user)
            db.flush()

    if identity.avatar_url:
        user.avatar_url = identity.avatar_url
    user.last_login_at = now
    db.commit()
    db.refresh(user)

    raw_token, _ = create_session(
        db,
        principal_type="student",
        principal_id=user.id,
        user_agent=request.headers.get("user-agent"),
    )
    set_session_cookie(
        response,
        cookie_name=get_settings().student_cookie_name,
        raw_token=raw_token,
    )
    return serialize_student_me(db, user)


@router.get("/student/me", response_model=StudentMeOut)
def student_me(
    student: User = Depends(get_current_student),
    db: Session = Depends(get_db),
) -> StudentMeOut:
    return serialize_student_me(db, student)


@router.post("/student/whatsapp/send-otp", response_model=SendOtpResponse)
def send_student_whatsapp_otp(
    payload: SendOtpRequest,
    student: User = Depends(get_current_student),
    db: Session = Depends(get_db),
) -> SendOtpResponse:
    settings = get_settings()
    try:
        phone = normalize_whatsapp_number(payload.whatsapp_number)
    except ValueError as exc:
        raise AppError(str(exc), status_code=400, code="INVALID_PHONE") from exc

    # Ensure number isn't already linked to a different student account
    other = db.scalar(
        select(User).where(User.whatsapp_number == phone, User.id != student.id)
    )
    if other is not None:
        raise ConflictError("This WhatsApp number is already linked to another student account.")

    now = utcnow()
    latest = db.scalar(
        select(WhatsAppOtp)
        .where(WhatsAppOtp.user_id == student.id, WhatsAppOtp.phone_number == phone)
        .order_by(WhatsAppOtp.created_at.desc())
    )
    if latest and ensure_aware(latest.resend_after) > now:
        wait_sec = int((ensure_aware(latest.resend_after) - now).total_seconds()) + 1
        raise AppError(
            f"Please wait {wait_sec}s before requesting another OTP.",
            status_code=429,
            code="OTP_COOLDOWN",
        )

    hour_ago = now - timedelta(hours=1)
    recent_count = db.scalar(
        select(func.count(WhatsAppOtp.id)).where(
            WhatsAppOtp.phone_number == phone,
            WhatsAppOtp.created_at >= hour_ago,
        )
    ) or 0
    if recent_count >= settings.otp_max_per_hour:
        raise AppError(
            "Too many OTP requests for this number. Please try again after an hour.",
            status_code=429,
            code="OTP_RATE_LIMIT",
        )

    code = generate_otp_code()
    send_whatsapp_otp(phone, code)

    otp_row = WhatsAppOtp(
        user_id=student.id,
        phone_number=phone,
        otp_hash=hash_otp(student.id, phone, code),
        attempts=0,
        expires_at=now + timedelta(minutes=settings.otp_ttl_minutes),
        resend_after=now + timedelta(seconds=settings.otp_resend_cooldown_seconds),
        created_at=now,
    )
    db.add(otp_row)
    db.commit()

    is_dev_console = (
        not settings.is_production
        and settings.whatsapp_otp_provider.strip().lower() == "console"
    )
    return SendOtpResponse(
        phone_number=phone,
        resend_after_seconds=settings.otp_resend_cooldown_seconds,
        expires_in_minutes=settings.otp_ttl_minutes,
        message=(
            "OTP generated (dev bypass mode)."
            if is_dev_console
            else "OTP sent to your WhatsApp number."
        ),
        dev_otp=code if is_dev_console else None,
    )


@router.post("/student/whatsapp/verify-otp", response_model=VerifyOtpResponse)
def verify_student_whatsapp_otp(
    payload: VerifyOtpRequest,
    student: User = Depends(get_current_student),
    db: Session = Depends(get_db),
) -> VerifyOtpResponse:
    settings = get_settings()
    try:
        phone = normalize_whatsapp_number(payload.whatsapp_number)
    except ValueError as exc:
        raise AppError(str(exc), status_code=400, code="INVALID_PHONE") from exc

    code = payload.otp_code.strip()
    if not code.isdigit() or len(code) != 6:
        raise AppError("Enter the 6-digit OTP code.", status_code=400, code="INVALID_OTP_FORMAT")

    other = db.scalar(
        select(User).where(User.whatsapp_number == phone, User.id != student.id)
    )
    if other is not None:
        raise ConflictError("This WhatsApp number is already linked to another student account.")

    otp_row = db.scalar(
        select(WhatsAppOtp)
        .where(
            WhatsAppOtp.user_id == student.id,
            WhatsAppOtp.phone_number == phone,
            WhatsAppOtp.consumed_at.is_(None),
        )
        .order_by(WhatsAppOtp.created_at.desc())
    )
    if otp_row is None:
        raise AppError("No active OTP found. Please request a new OTP.", status_code=400, code="OTP_NOT_FOUND")

    now = utcnow()
    if ensure_aware(otp_row.expires_at) <= now:
        raise AppError("This OTP has expired. Please request a new OTP.", status_code=400, code="OTP_EXPIRED")

    if otp_row.attempts >= settings.otp_max_attempts:
        raise AppError("Too many wrong attempts. Please request a new OTP.", status_code=429, code="OTP_LOCKED")

    expected_hash = hash_otp(student.id, phone, code)
    if not hmac.compare_digest(expected_hash, otp_row.otp_hash):
        otp_row.attempts += 1
        db.commit()
        remaining = max(0, settings.otp_max_attempts - otp_row.attempts)
        raise AppError(
            f"Incorrect OTP. {remaining} attempt(s) left.",
            status_code=400,
            code="OTP_MISMATCH",
        )

    otp_row.consumed_at = now
    student.whatsapp_number = phone
    student.whatsapp_verified_at = now
    db.commit()

    return VerifyOtpResponse(
        phone_number=phone,
        verified=True,
        message="WhatsApp number verified successfully.",
    )


def _validate_genuine_indian_mobile(raw: str) -> str:
    """Accept ONLY a genuine 10-digit Indian mobile number (with optional +91/91 prefix)."""
    import re

    value = raw.strip()
    if not value:
        raise AppError("Please enter your 10-digit mobile number.", status_code=400, code="INVALID_PHONE")
    if re.search(r"[^0-9+\s-]", value):
        raise AppError(
            "Mobile number can contain digits only (no letters or symbols).",
            status_code=400,
            code="INVALID_PHONE",
        )
    digits = re.sub(r"[\s-]", "", value)
    if digits.startswith("+91"):
        digits = digits[3:]
    elif digits.startswith("91") and len(digits) == 12:
        digits = digits[2:]
    if digits.startswith("+") or not digits.isdigit() or len(digits) != 10:
        raise AppError(
            "Enter an exact 10-digit mobile number (not 9 or 11 digits).",
            status_code=400,
            code="INVALID_PHONE",
        )
    if digits[0] not in "6789":
        raise AppError(
            "Enter a valid mobile number.",
            status_code=400,
            code="INVALID_PHONE",
        )
    if len(set(digits)) == 1:
        raise AppError(
            "Please enter a genuine mobile number.",
            status_code=400,
            code="INVALID_PHONE",
        )
    return f"+91{digits}"


@router.post("/student/complete-profile", response_model=StudentMeOut)
def complete_student_profile(
    payload: CompleteProfileRequest,
    student: User = Depends(get_current_student),
    db: Session = Depends(get_db),
) -> StudentMeOut:
    import re

    clean_name = payload.full_name.strip()
    if len(clean_name) < 2 or not re.search(r"[A-Za-z]", clean_name):
        raise AppError(
            "Please enter a valid full name.",
            status_code=400,
            code="INVALID_NAME",
        )

    raw_phone = payload.whatsapp_number or student.whatsapp_number or ""
    phone = _validate_genuine_indian_mobile(raw_phone)

    other = db.scalar(
        select(User).where(User.whatsapp_number == phone, User.id != student.id)
    )
    if other is not None:
        raise ConflictError(
            "This mobile number is already linked to another student account."
        )

    if student.whatsapp_number != phone:
        student.whatsapp_verified_at = None
    student.whatsapp_number = phone
    student.full_name = clean_name
    if payload.occupation is not None:
        student.occupation = payload.occupation.strip() or None
    if payload.college is not None:
        student.college = payload.college.strip() or None
    if payload.city is not None:
        student.city = payload.city.strip() or None
    student.whatsapp_opt_in = payload.whatsapp_opt_in
    student.profile_completed = True

    if student.approval_status in {"incomplete", "rejected"}:
        student.approval_status = "pending"
        student.rejection_reason = None

    db.commit()
    db.refresh(student)
    return serialize_student_me(db, student)


@router.patch("/student/profile", response_model=StudentMeOut)
def update_student_profile(
    payload: StudentProfileUpdateRequest,
    student: User = Depends(get_current_student),
    db: Session = Depends(get_db),
) -> StudentMeOut:
    if payload.full_name is not None:
        student.full_name = payload.full_name.strip()
    if payload.occupation is not None:
        student.occupation = payload.occupation.strip()
    if payload.college is not None:
        student.college = payload.college.strip() or None
    if payload.city is not None:
        student.city = payload.city.strip() or None
    if payload.whatsapp_opt_in is not None:
        student.whatsapp_opt_in = payload.whatsapp_opt_in
    db.commit()
    db.refresh(student)
    return serialize_student_me(db, student)


@router.post("/student/logout", response_model=MessageResponse)
def student_logout(
    response: Response,
    session_token: str | None = Cookie(default=None, alias=get_settings().student_cookie_name),
    db: Session = Depends(get_db),
) -> MessageResponse:
    revoke_session_by_token(db, session_token)
    clear_session_cookie(response, cookie_name=get_settings().student_cookie_name)
    return MessageResponse(message="Signed out successfully")


@router.post("/staff/login", response_model=StaffMeOut)
def staff_login(
    payload: StaffLoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> StaffMeOut:
    email = payload.email.strip().lower()
    ip = request.client.host if request.client else "unknown"
    key = f"{ip}:{email}"
    now = utcnow()

    recent_fails = [t for t in _STAFF_LOGIN_FAILS.get(key, []) if t > now - _STAFF_LOCKOUT_WINDOW]
    _STAFF_LOGIN_FAILS[key] = recent_fails
    if len(recent_fails) >= _STAFF_MAX_FAILS:
        raise AppError(
            "Too many failed sign-in attempts. Please wait 15 minutes and try again.",
            status_code=429,
            code="STAFF_LOGIN_LOCKED",
        )

    staff = db.scalar(select(StaffUser).where(StaffUser.email == email))
    if staff is None or not staff.is_active or not verify_password(payload.password, staff.password_hash):
        _STAFF_LOGIN_FAILS[key].append(now)
        raise AppError("Invalid email or password.", status_code=401, code="INVALID_CREDENTIALS")

    if payload.expected_role and staff.role != payload.expected_role and staff.role != "admin":
        raise AppError(
            "This account does not have access to this portal.",
            status_code=403,
            code="ROLE_MISMATCH",
        )

    _STAFF_LOGIN_FAILS.pop(key, None)
    staff.last_login_at = now
    db.commit()
    db.refresh(staff)

    raw_token, _ = create_session(
        db,
        principal_type="staff",
        principal_id=staff.id,
        user_agent=request.headers.get("user-agent"),
    )
    set_session_cookie(
        response,
        cookie_name=get_settings().staff_cookie_name,
        raw_token=raw_token,
    )
    return StaffMeOut.model_validate(staff)


@router.post("/staff/dev-login", response_model=StaffMeOut)
def staff_dev_login(
    payload: dict,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> StaffMeOut:
    """One-click staff sign-in strictly for local development (blocked in production)."""
    settings = get_settings()
    if settings.is_production:
        raise AppError("Disabled in production.", status_code=403, code="FORBIDDEN")

    role = str(payload.get("role") or "").strip()
    if role not in {"content_manager", "program_manager", "faculty"}:
        raise AppError("Invalid staff role.", status_code=400, code="INVALID_ROLE")

    staff = db.scalar(
        select(StaffUser)
        .where(StaffUser.role == role, StaffUser.is_active.is_(True))
        .order_by(StaffUser.created_at.asc())
    )
    if staff is None:
        raise AppError(
            f"No active {role} account found. Run `python -m app.scripts.seed_staff` first.",
            status_code=404,
            code="STAFF_NOT_FOUND",
        )

    staff.last_login_at = utcnow()
    db.commit()
    db.refresh(staff)

    raw_token, _ = create_session(
        db,
        principal_type="staff",
        principal_id=staff.id,
        user_agent=request.headers.get("user-agent"),
    )
    set_session_cookie(
        response,
        cookie_name=settings.staff_cookie_name,
        raw_token=raw_token,
    )
    return StaffMeOut.model_validate(staff)


@router.get("/staff/me", response_model=StaffMeOut)
def staff_me(staff: StaffUser = Depends(get_current_staff)) -> StaffMeOut:
    return StaffMeOut.model_validate(staff)


@router.post("/staff/logout", response_model=MessageResponse)
def staff_logout(
    response: Response,
    session_token: str | None = Cookie(default=None, alias=get_settings().staff_cookie_name),
    db: Session = Depends(get_db),
) -> MessageResponse:
    revoke_session_by_token(db, session_token)
    clear_session_cookie(response, cookie_name=get_settings().staff_cookie_name)
    return MessageResponse(message="Signed out successfully")
