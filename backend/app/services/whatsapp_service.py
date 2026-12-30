import logging

import httpx

from app.core.config import get_settings
from app.core.exceptions import AppError

logger = logging.getLogger(__name__)


def _to_meta_recipient(phone_e164: str) -> str:
    return phone_e164.lstrip("+")


def send_whatsapp_otp(phone_e164: str, otp_code: str) -> None:
    """Send 6-digit OTP via Direct Meta WhatsApp Cloud API (or console in local dev)."""
    settings = get_settings()
    provider = settings.whatsapp_otp_provider.strip().lower()

    if provider == "console":
        if settings.is_production:
            raise AppError(
                "Console OTP provider is forbidden in production.",
                status_code=500,
                code="INVALID_OTP_PROVIDER",
            )
        logger.warning("[DEV WHATSAPP OTP] Phone=%s OTP=%s", phone_e164, otp_code)
        print(f"\n>>> [DEV WHATSAPP OTP] {phone_e164} => {otp_code} <<<\n", flush=True)
        return

    token = settings.whatsapp_access_token.strip()
    phone_id = settings.whatsapp_phone_number_id.strip()
    template_name = settings.whatsapp_otp_template_name.strip()
    if not token or not phone_id or not template_name:
        raise AppError(
            "Meta WhatsApp Cloud API credentials are missing in backend .env.",
            status_code=503,
            code="WHATSAPP_NOT_CONFIGURED",
        )

    url = f"https://graph.facebook.com/{settings.whatsapp_api_version}/{phone_id}/messages"
    payload = {
        "messaging_product": "whatsapp",
        "to": _to_meta_recipient(phone_e164),
        "type": "template",
        "template": {
            "name": template_name,
            "language": {"code": settings.whatsapp_otp_template_lang},
            "components": [
                {
                    "type": "body",
                    "parameters": [{"type": "text", "text": otp_code}],
                },
                {
                    "type": "button",
                    "sub_type": "url",
                    "index": "0",
                    "parameters": [{"type": "text", "text": otp_code}],
                },
            ],
        },
    }

    try:
        res = httpx.post(
            url,
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
            },
            json=payload,
            timeout=15.0,
        )
    except httpx.HTTPError as exc:
        logger.exception("Meta WhatsApp API network error")
        raise AppError(
            "Could not reach WhatsApp service. Please try again in a moment.",
            status_code=502,
            code="WHATSAPP_NETWORK_ERROR",
        ) from exc

    if res.status_code >= 400:
        logger.error("Meta WhatsApp OTP error %s: %s", res.status_code, res.text[:500])
        raise AppError(
            "Failed to send WhatsApp OTP. Verify the number and try again.",
            status_code=502,
            code="WHATSAPP_SEND_FAILED",
        )


def send_whatsapp_status_alert(phone_e164: str | None, *, student_name: str, approved: bool, reason: str | None = None) -> None:
    """Best-effort WhatsApp notification when Program Manager approves/rejects a student."""
    if not phone_e164:
        return
    settings = get_settings()
    template_name = settings.whatsapp_status_template_name.strip()
    token = settings.whatsapp_access_token.strip()
    phone_id = settings.whatsapp_phone_number_id.strip()
    if settings.whatsapp_otp_provider.strip().lower() == "console":
        status_label = "APPROVED" if approved else f"REJECTED ({reason or 'no reason'})"
        print(f">>> [DEV WHATSAPP ALERT] {phone_e164} ({student_name}) => {status_label} <<<", flush=True)
        return
    if not template_name or not token or not phone_id:
        return

    status_text = (
        "approved! You can now log in and start learning."
        if approved
        else f"not approved yet. Reason: {reason or 'Please contact your Program Manager.'}"
    )
    url = f"https://graph.facebook.com/{settings.whatsapp_api_version}/{phone_id}/messages"
    payload = {
        "messaging_product": "whatsapp",
        "to": _to_meta_recipient(phone_e164),
        "type": "template",
        "template": {
            "name": template_name,
            "language": {"code": settings.whatsapp_otp_template_lang},
            "components": [
                {
                    "type": "body",
                    "parameters": [
                        {"type": "text", "text": student_name},
                        {"type": "text", "text": status_text},
                    ],
                }
            ],
        },
    }
    try:
        httpx.post(
            url,
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
            json=payload,
            timeout=10.0,
        )
    except Exception:
        logger.warning("Optional WhatsApp status alert failed for %s", phone_e164, exc_info=True)
