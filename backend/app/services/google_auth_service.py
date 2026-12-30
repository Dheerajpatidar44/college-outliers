import logging
from dataclasses import dataclass

from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token

from app.core.config import get_settings
from app.core.exceptions import AppError

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class GoogleIdentity:
    sub: str
    email: str
    full_name: str
    avatar_url: str | None


def verify_google_credential(credential: str) -> GoogleIdentity:
    settings = get_settings()
    client_id = settings.google_client_id.strip()
    if not client_id:
        raise AppError(
            "Google Login is not configured on the server (missing GOOGLE_CLIENT_ID).",
            status_code=503,
            code="GOOGLE_NOT_CONFIGURED",
        )

    try:
        info = google_id_token.verify_oauth2_token(
            credential,
            google_requests.Request(),
            client_id,
            clock_skew_in_seconds=10,
        )
    except Exception as exc:
        logger.warning("Google ID token verification failed: %s: %s", type(exc).__name__, exc)
        raise AppError(
            "Invalid or expired Google sign-in token.",
            status_code=401,
            code="INVALID_GOOGLE_TOKEN",
        ) from exc

    issuer = info.get("iss")
    if issuer not in {"accounts.google.com", "https://accounts.google.com"}:
        raise AppError("Invalid Google token issuer.", status_code=401, code="INVALID_GOOGLE_TOKEN")

    if not info.get("email_verified"):
        raise AppError("Your Google email must be verified.", status_code=403, code="EMAIL_NOT_VERIFIED")

    sub = str(info.get("sub") or "").strip()
    email = str(info.get("email") or "").strip().lower()
    full_name = str(info.get("name") or email.split("@")[0]).strip()
    avatar_url = info.get("picture")

    if not sub or not email:
        raise AppError("Google account did not return required email details.", status_code=400, code="INCOMPLETE_GOOGLE_PROFILE")

    return GoogleIdentity(
        sub=sub,
        email=email,
        full_name=full_name,
        avatar_url=str(avatar_url) if avatar_url else None,
    )
