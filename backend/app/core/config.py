import secrets
from functools import lru_cache
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parents[2]
_DEV_EPHEMERAL_SECRET = secrets.token_urlsafe(48)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_ROOT / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "College Outliers API"
    app_env: str = "development"
    debug: bool = True
    api_v1_prefix: str = "/api/v1"

    database_url: str = "postgresql+psycopg://USER:PASSWORD@HOST/DBNAME?sslmode=require"
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    upload_dir: str = "uploads"
    max_upload_mb: int = 25

    # Auth & Sessions
    jwt_secret_key: str = ""
    session_ttl_days: int = 14
    cookie_secure: bool = False
    cookie_samesite: str = "lax"
    student_cookie_name: str = "co_student_session"
    staff_cookie_name: str = "co_staff_session"

    # Google OAuth (Students)
    google_client_id: str = ""

    # Meta WhatsApp Cloud API (Direct)
    whatsapp_otp_provider: str = "meta"  # "meta" or "console" (dev only)
    whatsapp_api_version: str = "v21.0"
    whatsapp_access_token: str = ""
    whatsapp_phone_number_id: str = ""
    whatsapp_otp_template_name: str = "otp_verification"
    whatsapp_otp_template_lang: str = "en_US"
    whatsapp_status_template_name: str = ""
    otp_ttl_minutes: int = 5
    otp_resend_cooldown_seconds: int = 60
    otp_max_per_hour: int = 5
    otp_max_attempts: int = 5

    # Initial staff seed (env-only, never hardcoded)
    staff_seed_pm_email: str = ""
    staff_seed_pm_password: str = ""
    staff_seed_pm_name: str = "Program Manager"
    staff_seed_cm_email: str = ""
    staff_seed_cm_password: str = ""
    staff_seed_cm_name: str = "Content Manager"
    staff_seed_faculty_email: str = ""
    staff_seed_faculty_password: str = ""
    staff_seed_faculty_name: str = "Faculty"

    @field_validator("database_url", mode="before")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        if not isinstance(value, str):
            return value
        url = value.strip()
        # Normalize Neon / Heroku style postgres:// or postgresql:// URLs to psycopg v3
        if url.startswith("postgres://"):
            url = "postgresql+psycopg://" + url[len("postgres://") :]
        elif url.startswith("postgresql://") and not url.startswith("postgresql+"):
            url = "postgresql+psycopg://" + url[len("postgresql://") :]
        return url

    @property
    def is_production(self) -> bool:
        return self.app_env.strip().lower() in {"production", "prod"}

    @property
    def effective_jwt_secret(self) -> str:
        secret = self.jwt_secret_key.strip()
        if secret:
            return secret
        if self.is_production:
            raise RuntimeError("JWT_SECRET_KEY must be set in production")
        return _DEV_EPHEMERAL_SECRET

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def upload_path(self) -> Path:
        path = Path(self.upload_dir)
        if not path.is_absolute():
            path = BACKEND_ROOT / path
        path.mkdir(parents=True, exist_ok=True)
        return path

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()
