from fastapi import Cookie, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import AppError
from app.core.security import ensure_aware, hash_session_token, utcnow
from app.db.session import get_db
from app.models.auth import StaffUser, User, UserSession


def get_optional_student(
    db: Session = Depends(get_db),
    session_token: str | None = Cookie(default=None, alias=get_settings().student_cookie_name),
) -> User | None:
    if not session_token:
        return None
    token_hash = hash_session_token(session_token)
    row = db.execute(
        select(User, UserSession.expires_at)
        .join(UserSession, UserSession.principal_id == User.id)
        .where(
            UserSession.token_hash == token_hash,
            UserSession.principal_type == "student",
            UserSession.revoked_at.is_(None),
        )
    ).first()
    if row is None:
        return None
    user, expires_at = row
    if ensure_aware(expires_at) <= utcnow():
        return None
    return user


def get_current_student(
    student: User | None = Depends(get_optional_student),
) -> User:
    if student is None:
        raise AppError("Please sign in with Google to continue.", status_code=401, code="UNAUTHORIZED")
    return student


def require_approved_student(
    student: User = Depends(get_current_student),
) -> User:
    if not student.profile_completed:
        raise AppError(
            "Please complete your profile and verify your WhatsApp number first.",
            status_code=403,
            code="PROFILE_INCOMPLETE",
        )
    if student.approval_status != "approved":
        messages = {
            "pending": "Your account is awaiting approval from the Program Manager.",
            "rejected": student.rejection_reason or "Your account request was rejected.",
            "suspended": "Your account has been suspended. Please contact the Program Manager.",
        }
        raise AppError(
            messages.get(student.approval_status, "Your account is not approved yet."),
            status_code=403,
            code=f"ACCOUNT_{student.approval_status.upper()}",
        )
    return student


def get_optional_staff(
    db: Session = Depends(get_db),
    session_token: str | None = Cookie(default=None, alias=get_settings().staff_cookie_name),
) -> StaffUser | None:
    if not session_token:
        return None
    token_hash = hash_session_token(session_token)
    row = db.execute(
        select(StaffUser, UserSession.expires_at)
        .join(UserSession, UserSession.principal_id == StaffUser.id)
        .where(
            UserSession.token_hash == token_hash,
            UserSession.principal_type == "staff",
            UserSession.revoked_at.is_(None),
            StaffUser.is_active.is_(True),
        )
    ).first()
    if row is None:
        return None
    staff, expires_at = row
    if ensure_aware(expires_at) <= utcnow():
        return None
    return staff


def get_current_staff(
    staff: StaffUser | None = Depends(get_optional_staff),
) -> StaffUser:
    if staff is None:
        raise AppError("Staff sign-in required.", status_code=401, code="STAFF_UNAUTHORIZED")
    return staff


def require_staff_roles(*allowed_roles: str):
    def _dependency(staff: StaffUser = Depends(get_current_staff)) -> StaffUser:
        if staff.role not in allowed_roles and staff.role != "admin":
            raise AppError(
                "You do not have permission to access this resource.",
                status_code=403,
                code="FORBIDDEN",
            )
        return staff

    return _dependency
