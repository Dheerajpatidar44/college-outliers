import base64
import hashlib
import hmac
import re
import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.auth import UserSession

_PHONE_DIGITS_RE = re.compile(r"\D+")


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def ensure_aware(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def normalize_whatsapp_number(raw: str) -> str:
    digits = _PHONE_DIGITS_RE.sub("", raw or "")
    if raw.strip().startswith("+"):
        normalized = f"+{digits}"
    elif len(digits) == 10:
        normalized = f"+91{digits}"
    elif len(digits) == 12 and digits.startswith("91"):
        normalized = f"+{digits}"
    else:
        normalized = f"+{digits}" if digits else ""
    if not re.fullmatch(r"\+[1-9]\d{9,14}", normalized):
        raise ValueError("Enter a valid WhatsApp number (e.g. 9876543210 or +919876543210).")
    return normalized


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    derived = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1)
    return f"scrypt${base64.b64encode(salt).decode()}${base64.b64encode(derived).decode()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        scheme, salt_b64, hash_b64 = stored_hash.split("$", 2)
        if scheme != "scrypt":
            return False
        salt = base64.b64decode(salt_b64.encode())
        expected = base64.b64decode(hash_b64.encode())
        actual = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1)
        return hmac.compare_digest(actual, expected)
    except Exception:
        return False


def hash_session_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def hash_otp(user_id: UUID, phone_number: str, otp_code: str) -> str:
    secret = get_settings().effective_jwt_secret.encode("utf-8")
    msg = f"{user_id}:{phone_number}:{otp_code}".encode("utf-8")
    return hmac.new(secret, msg, hashlib.sha256).hexdigest()


def generate_otp_code() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"


def create_session(
    db: Session,
    *,
    principal_type: str,
    principal_id: UUID,
    user_agent: str | None = None,
) -> tuple[str, UserSession]:
    settings = get_settings()
    raw_token = secrets.token_urlsafe(40)
    now = utcnow()
    session = UserSession(
        principal_type=principal_type,
        principal_id=principal_id,
        token_hash=hash_session_token(raw_token),
        user_agent=(user_agent or "")[:250] or None,
        expires_at=now + timedelta(days=settings.session_ttl_days),
        created_at=now,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return raw_token, session


def revoke_session_by_token(db: Session, raw_token: str | None) -> None:
    if not raw_token:
        return
    token_hash = hash_session_token(raw_token)
    row = db.scalar(select(UserSession).where(UserSession.token_hash == token_hash))
    if row and row.revoked_at is None:
        row.revoked_at = utcnow()
        db.commit()


def revoke_all_sessions_for_principal(db: Session, principal_type: str, principal_id: UUID) -> None:
    now = utcnow()
    rows = db.scalars(
        select(UserSession).where(
            UserSession.principal_type == principal_type,
            UserSession.principal_id == principal_id,
            UserSession.revoked_at.is_(None),
        )
    ).all()
    for row in rows:
        row.revoked_at = now


def set_session_cookie(response: Response, *, cookie_name: str, raw_token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=cookie_name,
        value=raw_token,
        max_age=settings.session_ttl_days * 24 * 60 * 60,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,  # type: ignore[arg-type]
        path="/",
    )


def clear_session_cookie(response: Response, *, cookie_name: str) -> None:
    settings = get_settings()
    response.delete_cookie(
        key=cookie_name,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,  # type: ignore[arg-type]
        path="/",
    )
