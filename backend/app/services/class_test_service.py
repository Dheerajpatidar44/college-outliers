from __future__ import annotations

import hmac
import hashlib
import secrets
from datetime import timedelta
from pathlib import Path
from uuid import UUID

from fastapi import UploadFile
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.config import get_settings
from app.core.exceptions import AppError, NotFoundError
from app.core.security import ensure_aware, utcnow
from app.models.auth import User
from app.models.class_test import (
    ClassTest,
    ClassTestAttempt,
    ClassTestFile,
    ClassTestUnlockCode,
)
from app.models.course import Course, CourseDay
from app.schemas.class_test import (
    ClassTestFileOut,
    ClassTestOut,
    FacultyAttemptRowOut,
    StudentTestDetailOut,
    StudentTestSummaryOut,
)
from app.services.parser_service import parse_handout_to_html
from app.services.storage_service import storage_service

# Clear unambiguous uppercase alphabet (no 0/O/1/I confusion on classroom board)
_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def generate_short_code(length: int = 6) -> str:
    return "".join(secrets.choice(_CODE_ALPHABET) for _ in range(length))


def hash_unlock_code(test_id: UUID, code: str) -> str:
    secret = get_settings().effective_jwt_secret.encode("utf-8")
    msg = f"{test_id}:{code.strip().upper()}".encode("utf-8")
    return hmac.new(secret, msg, hashlib.sha256).hexdigest()


def serialize_test_file(f: ClassTestFile) -> ClassTestFileOut:
    prefix = get_settings().api_v1_prefix
    return ClassTestFileOut(
        id=f.id,
        test_id=f.test_id,
        original_filename=f.original_filename,
        content_type=f.content_type,
        file_size_bytes=f.file_size_bytes,
        download_url=f"{prefix}/class-tests/files/{f.id}/download",
    )


def get_test_or_404(db: Session, test_id: UUID) -> ClassTest:
    test = db.scalar(
        select(ClassTest)
        .where(ClassTest.id == test_id)
        .options(
            selectinload(ClassTest.course),
            selectinload(ClassTest.day),
            selectinload(ClassTest.starter_files),
            selectinload(ClassTest.unlock_codes),
            selectinload(ClassTest.attempts),
        )
    )
    if test is None:
        raise NotFoundError("Class test not found")
    return test


def serialize_class_test_admin(test: ClassTest) -> ClassTestOut:
    now = utcnow()
    active_exp = None
    for c in test.unlock_codes:
        if c.is_active and ensure_aware(c.expires_at) > now:
            if active_exp is None or ensure_aware(c.expires_at) > active_exp:
                active_exp = ensure_aware(c.expires_at)

    attempts = list(test.attempts or [])
    unlocked_count = len(attempts)
    in_progress_count = sum(1 for a in attempts if a.status == "in_progress")
    submitted_count = sum(
        1 for a in attempts if a.status in ("submitted", "auto_submitted", "graded")
    )
    graded_count = sum(1 for a in attempts if a.status == "graded")

    return ClassTestOut(
        id=test.id,
        course_id=test.course_id,
        course_day_id=test.course_day_id,
        day_number=test.day.day_number if test.day else 0,
        course_title=test.course.title if test.course else "",
        title=test.title,
        set_label=test.set_label,
        paper_html=test.paper_html,
        paper_filename=test.paper_filename,
        duration_minutes=test.duration_minutes,
        core_max_marks=test.core_max_marks,
        stretch_max_marks=test.stretch_max_marks,
        max_marks=test.max_marks,
        pass_marks=test.pass_marks,
        results_published=test.results_published,
        status=test.status,  # type: ignore[arg-type]
        starter_files=[serialize_test_file(f) for f in test.starter_files],
        active_code_expires_at=active_exp,
        unlocked_count=unlocked_count,
        in_progress_count=in_progress_count,
        submitted_count=submitted_count,
        graded_count=graded_count,
        created_at=test.created_at,
        updated_at=test.updated_at,
    )


def compute_grade(total_marks: int, max_marks: int, pass_marks: int) -> tuple[int, str]:
    safe_max = max(max_marks, 1)
    percent = round((total_marks / safe_max) * 100)
    if total_marks < pass_marks:
        return percent, "Needs Practice"
    if percent >= 90:
        return percent, "A+"
    if percent >= 75:
        return percent, "A"
    if percent >= 60:
        return percent, "B"
    return percent, "C"


def serialize_student_test_summary(
    test: ClassTest,
    attempt: ClassTestAttempt | None,
) -> StudentTestSummaryOut:
    show_results = (
        test.results_published
        and attempt is not None
        and attempt.status == "graded"
    )
    passed = None
    percent = None
    grade = None
    if show_results and attempt is not None and attempt.total_marks is not None:
        passed = attempt.total_marks >= test.pass_marks
        percent, grade = compute_grade(attempt.total_marks, test.max_marks, test.pass_marks)

    return StudentTestSummaryOut(
        id=test.id,
        course_day_id=test.course_day_id,
        title=test.title,
        set_label=test.set_label,
        duration_minutes=test.duration_minutes,
        core_max_marks=test.core_max_marks,
        stretch_max_marks=test.stretch_max_marks,
        max_marks=test.max_marks,
        pass_marks=test.pass_marks,
        results_published=test.results_published,
        is_unlocked=attempt is not None,
        attempt_status=attempt.status if attempt else None,  # type: ignore[arg-type]
        started_at=attempt.started_at if attempt else None,
        ends_at=attempt.ends_at if attempt else None,
        submitted_at=attempt.submitted_at if attempt else None,
        submission_filename=attempt.submission_filename if attempt else None,
        core_marks=attempt.core_marks if show_results and attempt else None,
        stretch_marks=attempt.stretch_marks if show_results and attempt else None,
        total_marks=attempt.total_marks if show_results and attempt else None,
        percent=percent,
        grade=grade,
        passed=passed,
        feedback=attempt.feedback if show_results and attempt else None,
    )


def serialize_student_test_detail(
    test: ClassTest,
    attempt: ClassTestAttempt | None,
) -> StudentTestDetailOut:
    base = serialize_student_test_summary(test, attempt)
    if attempt is None:
        return StudentTestDetailOut(
            **base.model_dump(),
            paper_html="",
            starter_files=[],
            server_now=utcnow(),
        )
    return StudentTestDetailOut(
        **base.model_dump(),
        paper_html=test.paper_html,
        starter_files=[serialize_test_file(f) for f in test.starter_files],
        server_now=utcnow(),
    )


def serialize_faculty_attempt(attempt: ClassTestAttempt, test: ClassTest) -> FacultyAttemptRowOut:
    prefix = get_settings().api_v1_prefix
    student = attempt.student
    passed = None
    percent = None
    grade = None
    if attempt.status == "graded" and attempt.total_marks is not None:
        passed = attempt.total_marks >= test.pass_marks
        percent, grade = compute_grade(attempt.total_marks, test.max_marks, test.pass_marks)

    return FacultyAttemptRowOut(
        id=attempt.id,
        test_id=attempt.test_id,
        user_id=attempt.user_id,
        student_name=student.full_name if student else "Unknown Student",
        student_email=student.email if student else "",
        student_avatar_url=student.avatar_url if student else None,
        whatsapp_number=student.whatsapp_number if student else None,
        status=attempt.status,  # type: ignore[arg-type]
        started_at=attempt.started_at,
        ends_at=attempt.ends_at,
        submitted_at=attempt.submitted_at,
        submission_filename=attempt.submission_filename,
        submission_size_bytes=attempt.submission_size_bytes,
        submission_download_url=(
            f"{prefix}/class-tests/attempts/{attempt.id}/download"
            if attempt.submission_path
            else None
        ),
        student_note=attempt.student_note or "",
        core_marks=attempt.core_marks,
        stretch_marks=attempt.stretch_marks,
        total_marks=attempt.total_marks,
        percent=percent,
        grade=grade,
        passed=passed,
        feedback=attempt.feedback or "",
        graded_at=attempt.graded_at,
    )


async def save_test_paper_file(
    db: Session,
    test: ClassTest,
    upload: UploadFile,
) -> ClassTest:
    filename = upload.filename or "paper.docx"
    ext = Path(filename).suffix.lower()
    if ext not in {".docx", ".pdf"}:
        raise AppError(
            "Test paper must be a .docx or .pdf file.",
            status_code=400,
            code="INVALID_PAPER_FORMAT",
        )
    original_name, stored_name, _size_bytes, _mime = await storage_service.save_upload(upload)
    abs_path = storage_service.get_file_path(stored_name)
    try:
        title, _sections, html = parse_handout_to_html(abs_path, fallback_title=test.title)
    except Exception as exc:
        storage_service.delete_file(stored_name)
        raise AppError(
            f"Could not parse test paper: {exc}",
            status_code=400,
            code="PAPER_PARSE_FAILED",
        ) from exc
    if html and html.strip():
        test.paper_html = html
    test.paper_filename = original_name
    if not test.title.strip():
        test.title = title
    db.commit()
    return get_test_or_404(db, test.id)


async def save_test_starter_file(
    db: Session,
    test: ClassTest,
    upload: UploadFile,
) -> ClassTestFile:
    original_name, stored_name, size_bytes, mime_type = await storage_service.save_upload(upload)
    row = ClassTestFile(
        test_id=test.id,
        original_filename=original_name,
        stored_path=stored_name,
        content_type=mime_type,
        file_size_bytes=size_bytes,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row
