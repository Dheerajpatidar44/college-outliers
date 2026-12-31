"""One-time staff account seed script driven purely by backend/.env.

Usage:
    cd backend
    .\\.venv\\Scripts\\python.exe -m app.scripts.seed_staff
"""
from sqlalchemy import select

from app.core.config import get_settings
from app.core.security import hash_password
from app.db.session import get_session_factory
from app.models.auth import StaffUser


def upsert_staff(email: str, password: str, full_name: str, role: str) -> None:
    if not email or not password:
        print(f"Skipping {role}: env email/password not configured.")
        return
    clean_email = email.strip().lower()
    SessionLocal = get_session_factory()
    with SessionLocal() as db:
        existing = db.scalar(select(StaffUser).where(StaffUser.email == clean_email))
        if existing:
            existing.full_name = full_name.strip() or existing.full_name
            existing.role = role
            existing.password_hash = hash_password(password)
            existing.is_active = True
            print(f"Updated staff account: {clean_email} ({role})")
        else:
            db.add(
                StaffUser(
                    email=clean_email,
                    full_name=full_name.strip() or role.replace("_", " ").title(),
                    password_hash=hash_password(password),
                    role=role,
                    is_active=True,
                )
            )
            print(f"Created staff account: {clean_email} ({role})")
        db.commit()


def main() -> None:
    settings = get_settings()
    upsert_staff(
        settings.staff_seed_pm_email,
        settings.staff_seed_pm_password,
        settings.staff_seed_pm_name,
        "program_manager",
    )
    upsert_staff(
        settings.staff_seed_cm_email,
        settings.staff_seed_cm_password,
        settings.staff_seed_cm_name,
        "content_manager",
    )
    upsert_staff(
        settings.staff_seed_faculty_email,
        settings.staff_seed_faculty_password,
        settings.staff_seed_faculty_name,
        "faculty",
    )


if __name__ == "__main__":
    main()
