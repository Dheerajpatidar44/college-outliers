from __future__ import annotations

import csv
import hmac
import io
import math
import time
from collections import defaultdict
from datetime import timedelta
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import (
    get_optional_staff,
    get_optional_student,
    require_approved_student,
    require_staff_roles,
)
from app.core.exceptions import AppError, NotFoundError
from app.core.security import ensure_aware, utcnow
from app.db.session import get_db
from app.models.auth import (
    StaffUser,
    StudentLessonProgress,
    StudentQuizAttempt,
    User,
)
from app.models.class_test import (
    ClassTest,
    ClassTestAttempt,
    ClassTestFile,
    ClassTestUnlockCode,
)
from app.models.content import Lesson
from app.models.course import Course, CourseDay
from app.schemas.class_test import (
    ClassTestCreate,
    ClassTestFileOut,
    ClassTestOut,
    ClassTestUpdate,
    FacultyAttemptRowOut,
    FacultyOverviewOut,
    FacultyStudentScoreRowOut,
    FacultyStudentScoresResponse,
    GenerateUnlockCodeRequest,
    GenerateUnlockCodeResponse,
    GradeAttemptRequest,
    StudentPublishedTestResultOut,
    StudentTestDetailOut,
    StudentTestUnlockRequest,
)
from app.schemas.common import MessageResponse
from app.services import class_test_service as svc
from app.services.progress_service import compute_streak_from_dates
from app.services.storage_service import storage_service

router = APIRouter(tags=["class-tests"])

# Simple in-memory rate limit against brute-forcing 6-char unlock codes (max 5 tries / 5 min)
_FAILED_UNLOCK_ATTEMPTS: dict[str, list[float]] = defaultdict(list)


def _check_unlock_rate_limit(key: str) -> None:
    now = time.monotonic()
    recent = [t for t in _FAILED_UNLOCK_ATTEMPTS[key] if now - t < 300]
    _FAILED_UNLOCK_ATTEMPTS[key] = recent
    if len(recent) >= 5:
        raise AppError(
            "Too many wrong unlock code attempts. Please wait 5 minutes.",
            status_code=429,
            code="UNLOCK_RATE_LIMITED",
        )


def _record_failed_unlock(key: str) -> None:
    _FAILED_UNLOCK_ATTEMPTS[key].append(time.monotonic())


def _clear_failed_unlock(key: str) -> None:
    _FAILED_UNLOCK_ATTEMPTS.pop(key, None)


# ============================================================
# CONTENT MANAGER: Create / Edit / Upload Tests & Starter Files
# ============================================================


@router.get(
    "/days/{day_id}/class-tests",
    response_model=list[ClassTestOut],
    dependencies=[Depends(require_staff_roles("content_manager", "faculty", "program_manager", "admin"))],
)
def list_day_class_tests(day_id: UUID, db: Session = Depends(get_db)) -> list[ClassTestOut]:
    tests = list(
        db.scalars(
            select(ClassTest)
            .where(ClassTest.course_day_id == day_id)
            .options(
                selectinload(ClassTest.course),
                selectinload(ClassTest.day),
                selectinload(ClassTest.starter_files),
                selectinload(ClassTest.unlock_codes),
                selectinload(ClassTest.attempts),
            )
            .order_by(ClassTest.created_at.asc())
        ).all()
    )
    return [svc.serialize_class_test_admin(t) for t in tests]


@router.post(
    "/days/{day_id}/class-tests",
    response_model=ClassTestOut,
    status_code=201,
    dependencies=[Depends(require_staff_roles("content_manager", "admin"))],
)
def create_day_class_test(
    day_id: UUID,
    payload: ClassTestCreate,
    db: Session = Depends(get_db),
) -> ClassTestOut:
    day = db.scalar(select(CourseDay).where(CourseDay.id == day_id))
    if day is None:
        raise NotFoundError("Course day not found")
    max_marks = payload.core_max_marks + payload.stretch_max_marks
    if max_marks <= 0:
        max_marks = 50
    test = ClassTest(
        course_id=day.course_id,
        course_day_id=day.id,
        title=payload.title.strip(),
        set_label=payload.set_label.strip(),
        duration_minutes=payload.duration_minutes,
        core_max_marks=payload.core_max_marks,
        stretch_max_marks=payload.stretch_max_marks,
        max_marks=max_marks,
        pass_marks=min(payload.pass_marks, max_marks),
        status=payload.status,
    )
    db.add(test)
    db.commit()
    return svc.serialize_class_test_admin(svc.get_test_or_404(db, test.id))


@router.put(
    "/class-tests/{test_id}",
    response_model=ClassTestOut,
    dependencies=[Depends(require_staff_roles("content_manager", "admin"))],
)
def update_class_test(
    test_id: UUID,
    payload: ClassTestUpdate,
    db: Session = Depends(get_db),
) -> ClassTestOut:
    test = svc.get_test_or_404(db, test_id)
    if payload.title is not None:
        test.title = payload.title.strip()
    if payload.set_label is not None:
        test.set_label = payload.set_label.strip()
    if payload.paper_html is not None:
        test.paper_html = payload.paper_html
    if payload.duration_minutes is not None:
        test.duration_minutes = payload.duration_minutes
    if payload.core_max_marks is not None:
        test.core_max_marks = payload.core_max_marks
    if payload.stretch_max_marks is not None:
        test.stretch_max_marks = payload.stretch_max_marks
    test.max_marks = test.core_max_marks + test.stretch_max_marks
    if payload.pass_marks is not None:
        test.pass_marks = min(payload.pass_marks, max(test.max_marks, 0))
    if payload.status is not None:
        test.status = payload.status
    if payload.results_published is not None:
        test.results_published = payload.results_published
    db.commit()
    return svc.serialize_class_test_admin(svc.get_test_or_404(db, test.id))


@router.delete(
    "/class-tests/{test_id}",
    response_model=MessageResponse,
    dependencies=[Depends(require_staff_roles("content_manager", "admin"))],
)
def delete_class_test(test_id: UUID, db: Session = Depends(get_db)) -> MessageResponse:
    test = svc.get_test_or_404(db, test_id)
    for f in test.starter_files:
        storage_service.delete_file(f.stored_path)
    for a in test.attempts:
        if a.submission_path:
            storage_service.delete_file(a.submission_path)
    db.delete(test)
    db.commit()
    return MessageResponse(message="Class test deleted.")


@router.post(
    "/class-tests/{test_id}/upload-paper",
    response_model=ClassTestOut,
    dependencies=[Depends(require_staff_roles("content_manager", "admin"))],
)
async def upload_class_test_paper(
    test_id: UUID,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
) -> ClassTestOut:
    test = svc.get_test_or_404(db, test_id)
    updated = await svc.save_test_paper_file(db, test, file)
    return svc.serialize_class_test_admin(updated)


@router.post(
    "/class-tests/{test_id}/upload-files",
    response_model=list[ClassTestFileOut],
    dependencies=[Depends(require_staff_roles("content_manager", "admin"))],
)
async def upload_class_test_starter_files(
    test_id: UUID,
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
) -> list[ClassTestFileOut]:
    test = svc.get_test_or_404(db, test_id)
    created: list[ClassTestFileOut] = []
    for upload in files:
        row = await svc.save_test_starter_file(db, test, upload)
        created.append(svc.serialize_test_file(row))
    return created


@router.delete(
    "/class-tests/files/{file_id}",
    response_model=MessageResponse,
    dependencies=[Depends(require_staff_roles("content_manager", "admin"))],
)
def delete_class_test_file(file_id: UUID, db: Session = Depends(get_db)) -> MessageResponse:
    row = db.scalar(select(ClassTestFile).where(ClassTestFile.id == file_id))
    if row is None:
        raise NotFoundError("Starter file not found")
    storage_service.delete_file(row.stored_path)
    db.delete(row)
    db.commit()
    return MessageResponse(message="Starter file removed.")


# ============================================================
# FILE DOWNLOADS (Strictly locked for students until unlocked!)
# ============================================================


@router.get("/class-tests/files/{file_id}/download")
def download_class_test_starter_file(
    file_id: UUID,
    staff: StaffUser | None = Depends(get_optional_staff),
    student: User | None = Depends(get_optional_student),
    db: Session = Depends(get_db),
) -> FileResponse:
    row = db.scalar(select(ClassTestFile).where(ClassTestFile.id == file_id))
    if row is None:
        raise NotFoundError("File not found")

    if staff is None:
        if student is None or student.approval_status != "approved":
            raise AppError("Authentication required", status_code=401, code="UNAUTHORIZED")
        attempt = db.scalar(
            select(ClassTestAttempt.id).where(
                ClassTestAttempt.test_id == row.test_id,
                ClassTestAttempt.user_id == student.id,
            )
        )
        if attempt is None:
            raise AppError(
                "This test is locked. Enter the faculty unlock code first.",
                status_code=403,
                code="TEST_LOCKED",
            )

    path = storage_service.get_file_path(row.stored_path)
    return FileResponse(
        path=path,
        media_type=row.content_type,
        filename=row.original_filename,
        content_disposition_type="attachment",
    )


@router.get(
    "/class-tests/attempts/{attempt_id}/download",
    dependencies=[Depends(require_staff_roles("faculty", "program_manager", "content_manager", "admin"))],
)
def download_student_test_submission(
    attempt_id: UUID,
    db: Session = Depends(get_db),
) -> FileResponse:
    attempt = db.scalar(select(ClassTestAttempt).where(ClassTestAttempt.id == attempt_id))
    if attempt is None or not attempt.submission_path:
        raise NotFoundError("Submission file not found")
    path = storage_service.get_file_path(attempt.submission_path)
    return FileResponse(
        path=path,
        media_type=attempt.submission_content_type or "application/octet-stream",
        filename=attempt.submission_filename or "submission.xlsx",
        content_disposition_type="attachment",
    )


# ============================================================
# FACULTY: Overview, Live Unlock Codes, Grading & Scores Tracker
# ============================================================


@router.get(
    "/faculty/overview",
    response_model=FacultyOverviewOut,
    dependencies=[Depends(require_staff_roles("faculty", "admin"))],
)
def get_faculty_overview(db: Session = Depends(get_db)) -> FacultyOverviewOut:
    tests = list(
        db.scalars(
            select(ClassTest)
            .options(
                selectinload(ClassTest.course),
                selectinload(ClassTest.day),
                selectinload(ClassTest.starter_files),
                selectinload(ClassTest.unlock_codes),
                selectinload(ClassTest.attempts).selectinload(ClassTestAttempt.student),
            )
            .order_by(ClassTest.created_at.desc())
        ).all()
    )
    serialized_tests = [svc.serialize_class_test_admin(t) for t in tests]
    active_codes = sum(1 for t in serialized_tests if t.active_code_expires_at is not None)
    total_submissions = sum(t.submitted_count for t in serialized_tests)
    graded_count = sum(t.graded_count for t in serialized_tests)
    pending_grading = max(0, total_submissions - graded_count)
    total_students = int(
        db.scalar(select(func.count(User.id)).where(User.approval_status == "approved")) or 0
    )

    pending_rows: list[tuple[ClassTestAttempt, ClassTest]] = []
    for t in tests:
        for a in t.attempts:
            if a.status in ("submitted", "auto_submitted"):
                pending_rows.append((a, t))
    pending_rows.sort(key=lambda pair: pair[0].submitted_at or pair[0].started_at)

    return FacultyOverviewOut(
        total_tests=len(tests),
        active_codes_count=active_codes,
        total_submissions=total_submissions,
        pending_grading=pending_grading,
        graded_count=graded_count,
        total_students=total_students,
        tests=serialized_tests,
        pending_preview=[svc.serialize_faculty_attempt(a, t) for a, t in pending_rows[:6]],
    )


@router.get(
    "/faculty/tests",
    response_model=list[ClassTestOut],
    dependencies=[Depends(require_staff_roles("faculty", "admin"))],
)
def list_faculty_tests(db: Session = Depends(get_db)) -> list[ClassTestOut]:
    tests = list(
        db.scalars(
            select(ClassTest)
            .options(
                selectinload(ClassTest.course),
                selectinload(ClassTest.day),
                selectinload(ClassTest.starter_files),
                selectinload(ClassTest.unlock_codes),
                selectinload(ClassTest.attempts),
            )
            .order_by(ClassTest.created_at.desc())
        ).all()
    )
    return [svc.serialize_class_test_admin(t) for t in tests]


@router.post(
    "/faculty/tests/{test_id}/unlock-code",
    response_model=GenerateUnlockCodeResponse,
)
def generate_test_unlock_code(
    test_id: UUID,
    payload: GenerateUnlockCodeRequest,
    faculty: StaffUser = Depends(require_staff_roles("faculty", "admin")),
    db: Session = Depends(get_db),
) -> GenerateUnlockCodeResponse:
    test = svc.get_test_or_404(db, test_id)
    now = utcnow()
    # Deactivate any previously active codes for this test
    for old_code in test.unlock_codes:
        if old_code.is_active:
            old_code.is_active = False

    raw_code = svc.generate_short_code(6)
    expires_at = now + timedelta(minutes=payload.valid_minutes)
    db.add(
        ClassTestUnlockCode(
            test_id=test.id,
            code_hash=svc.hash_unlock_code(test.id, raw_code),
            expires_at=expires_at,
            is_active=True,
            created_by_id=faculty.id,
            created_at=now,
        )
    )
    db.commit()
    return GenerateUnlockCodeResponse(
        test_id=test.id,
        code=raw_code,
        valid_minutes=payload.valid_minutes,
        expires_at=expires_at,
    )


@router.post(
    "/faculty/tests/{test_id}/lock-code",
    response_model=MessageResponse,
    dependencies=[Depends(require_staff_roles("faculty", "admin"))],
)
def lock_test_unlock_code(test_id: UUID, db: Session = Depends(get_db)) -> MessageResponse:
    test = svc.get_test_or_404(db, test_id)
    for c in test.unlock_codes:
        c.is_active = False
    db.commit()
    return MessageResponse(message="Unlock code locked. No new students can unlock now.")


@router.post(
    "/faculty/tests/{test_id}/publish-results",
    response_model=ClassTestOut,
    dependencies=[Depends(require_staff_roles("faculty", "admin"))],
)
def toggle_publish_test_results(
    test_id: UUID,
    published: bool = Query(default=True),
    db: Session = Depends(get_db),
) -> ClassTestOut:
    test = svc.get_test_or_404(db, test_id)
    test.results_published = published
    db.commit()
    return svc.serialize_class_test_admin(svc.get_test_or_404(db, test.id))


@router.get(
    "/faculty/tests/{test_id}/attempts",
    response_model=list[FacultyAttemptRowOut],
    dependencies=[Depends(require_staff_roles("faculty", "admin"))],
)
def list_faculty_test_attempts(
    test_id: UUID,
    db: Session = Depends(get_db),
) -> list[FacultyAttemptRowOut]:
    test = svc.get_test_or_404(db, test_id)
    attempts = list(
        db.scalars(
            select(ClassTestAttempt)
            .where(ClassTestAttempt.test_id == test.id)
            .options(selectinload(ClassTestAttempt.student))
            .order_by(ClassTestAttempt.submitted_at.desc().nulls_last(), ClassTestAttempt.started_at.desc())
        ).all()
    )
    return [svc.serialize_faculty_attempt(a, test) for a in attempts]


@router.post(
    "/faculty/attempts/{attempt_id}/grade",
    response_model=FacultyAttemptRowOut,
)
def grade_test_attempt(
    attempt_id: UUID,
    payload: GradeAttemptRequest,
    faculty: StaffUser = Depends(require_staff_roles("faculty", "admin")),
    db: Session = Depends(get_db),
) -> FacultyAttemptRowOut:
    attempt = db.scalar(
        select(ClassTestAttempt)
        .where(ClassTestAttempt.id == attempt_id)
        .options(selectinload(ClassTestAttempt.student), selectinload(ClassTestAttempt.test))
    )
    if attempt is None:
        raise NotFoundError("Test attempt not found")
    test = attempt.test
    core = min(payload.core_marks, test.core_max_marks)
    stretch = min(payload.stretch_marks, test.stretch_max_marks)
    attempt.core_marks = core
    attempt.stretch_marks = stretch
    attempt.total_marks = core + stretch
    attempt.feedback = payload.feedback.strip()
    attempt.status = "graded"
    attempt.graded_by_id = faculty.id
    attempt.graded_at = utcnow()
    db.commit()
    db.refresh(attempt)
    return svc.serialize_faculty_attempt(attempt, test)


@router.delete(
    "/faculty/attempts/{attempt_id}",
    response_model=MessageResponse,
    dependencies=[Depends(require_staff_roles("faculty", "admin"))],
)
def reset_test_attempt(attempt_id: UUID, db: Session = Depends(get_db)) -> MessageResponse:
    attempt = db.scalar(select(ClassTestAttempt).where(ClassTestAttempt.id == attempt_id))
    if attempt is None:
        raise NotFoundError("Test attempt not found")
    if attempt.submission_path:
        storage_service.delete_file(attempt.submission_path)
    db.delete(attempt)
    db.commit()
    return MessageResponse(message="Student attempt reset. Student can unlock again.")


def _build_faculty_student_scores(
    db: Session,
    search: str | None = None,
    page: int = 1,
    page_size: int = 10,
    export_all: bool = False,
) -> FacultyStudentScoresResponse:
    stmt = select(User).where(User.approval_status == "approved")
    if search and search.strip():
        q = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                User.full_name.ilike(q),
                User.email.ilike(q),
                User.whatsapp_number.ilike(q),
            )
        )
    total = int(db.scalar(select(func.count()).select_from(stmt.subquery())) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if not export_all else 1
    safe_page = min(max(page, 1), total_pages)

    query = stmt.order_by(User.full_name.asc())
    if not export_all:
        query = query.offset((safe_page - 1) * page_size).limit(page_size)
    users = list(db.scalars(query).all())
    user_ids = [u.id for u in users]

    tests = list(
        db.scalars(
            select(ClassTest)
            .options(selectinload(ClassTest.day))
            .order_by(ClassTest.created_at.asc())
        ).all()
    )
    total_lessons = int(
        db.scalar(
            select(func.count(Lesson.id))
            .join(CourseDay, Lesson.course_day_id == CourseDay.id)
            .join(Course, CourseDay.course_id == Course.id)
            .where(Course.status == "published", CourseDay.status == "published")
        )
        or 0
    )

    lesson_counts: dict[UUID, int] = defaultdict(int)
    lesson_pts: dict[UUID, int] = defaultdict(int)
    quiz_pts: dict[UUID, int] = defaultdict(int)
    dates_by_user: dict[UUID, list] = defaultdict(list)
    test_scores_map: dict[UUID, dict[str, int | None]] = defaultdict(dict)

    if user_ids:
        for uid, pts, dt in db.execute(
            select(
                StudentLessonProgress.user_id,
                StudentLessonProgress.points_awarded,
                StudentLessonProgress.completed_at,
            ).where(StudentLessonProgress.user_id.in_(user_ids))
        ).all():
            lesson_counts[uid] += 1
            lesson_pts[uid] += int(pts)
            dates_by_user[uid].append(dt)

        for uid, pts, dt in db.execute(
            select(
                StudentQuizAttempt.user_id,
                StudentQuizAttempt.points_awarded,
                StudentQuizAttempt.created_at,
            ).where(StudentQuizAttempt.user_id.in_(user_ids))
        ).all():
            quiz_pts[uid] += int(pts)
            dates_by_user[uid].append(dt)

        for att in db.scalars(
            select(ClassTestAttempt).where(ClassTestAttempt.user_id.in_(user_ids))
        ).all():
            test_scores_map[att.user_id][str(att.test_id)] = att.total_marks

    test_headers = [
        {"id": str(t.id), "label": f"D{t.day.day_number if t.day else 0} {t.set_label}"}
        for t in tests
    ]
    rows = [
        FacultyStudentScoreRowOut(
            user_id=u.id,
            full_name=u.full_name,
            email=u.email,
            avatar_url=u.avatar_url,
            whatsapp_number=u.whatsapp_number,
            lessons_done=lesson_counts.get(u.id, 0),
            total_lessons=total_lessons,
            quiz_points=quiz_pts.get(u.id, 0),
            total_points=lesson_pts.get(u.id, 0) + quiz_pts.get(u.id, 0),
            streak=compute_streak_from_dates(dates_by_user.get(u.id, [])),
            test_scores={t["id"]: test_scores_map.get(u.id, {}).get(t["id"]) for t in test_headers},
        )
        for u in users
    ]
    return FacultyStudentScoresResponse(
        tests=test_headers,
        students=rows,
        total=total,
        page=safe_page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get(
    "/faculty/students",
    response_model=FacultyStudentScoresResponse,
    dependencies=[Depends(require_staff_roles("faculty", "admin"))],
)
def list_faculty_student_scores(
    search: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=5, le=100),
    db: Session = Depends(get_db),
) -> FacultyStudentScoresResponse:
    return _build_faculty_student_scores(db, search=search, page=page, page_size=page_size)


@router.get(
    "/faculty/students/export",
    dependencies=[Depends(require_staff_roles("faculty", "program_manager", "admin"))],
)
def export_faculty_student_scores_csv(db: Session = Depends(get_db)) -> StreamingResponse:
    data = _build_faculty_student_scores(db, export_all=True)
    output = io.StringIO()
    writer = csv.writer(output)
    header = [
        "Student Name",
        "Email",
        "WhatsApp",
        "Lessons Done",
        "Total Lessons",
        "Quiz Points",
        "Total Points",
        "Streak (Days)",
        *[t["label"] for t in data.tests],
    ]
    writer.writerow(header)
    for s in data.students:
        writer.writerow([
            s.full_name,
            s.email,
            s.whatsapp_number or "",
            s.lessons_done,
            s.total_lessons,
            s.quiz_points,
            s.total_points,
            s.streak,
            *["" if s.test_scores.get(t["id"]) is None else s.test_scores[t["id"]] for t in data.tests],
        ])
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="student_scores.csv"'},
    )


# ============================================================
# STUDENT: Locked Status -> Code Unlock -> Timer -> Submit File
# ============================================================


@router.get("/student/test-results", response_model=list[StudentPublishedTestResultOut])
def list_student_published_test_results(
    student: User = Depends(require_approved_student),
    db: Session = Depends(get_db),
) -> list[StudentPublishedTestResultOut]:
    rows = db.execute(
        select(ClassTestAttempt, ClassTest, CourseDay, Course)
        .join(ClassTest, ClassTest.id == ClassTestAttempt.test_id)
        .join(CourseDay, CourseDay.id == ClassTest.course_day_id)
        .join(Course, Course.id == ClassTest.course_id)
        .where(
            ClassTestAttempt.user_id == student.id,
            ClassTestAttempt.status == "graded",
            ClassTest.results_published.is_(True),
        )
        .order_by(ClassTestAttempt.graded_at.desc().nulls_last(), ClassTestAttempt.submitted_at.desc())
    ).all()

    results: list[StudentPublishedTestResultOut] = []
    for att, test, day, course in rows:
        total = att.total_marks or 0
        percent, grade = svc.compute_grade(total, test.max_marks, test.pass_marks)
        results.append(
            StudentPublishedTestResultOut(
                attempt_id=att.id,
                test_id=test.id,
                course_slug=course.slug,
                course_title=course.title,
                day_number=day.day_number,
                title=test.title,
                set_label=test.set_label,
                core_marks=att.core_marks or 0,
                core_max_marks=test.core_max_marks,
                stretch_marks=att.stretch_marks or 0,
                stretch_max_marks=test.stretch_max_marks,
                total_marks=total,
                max_marks=test.max_marks,
                pass_marks=test.pass_marks,
                percent=percent,
                grade=grade,
                passed=total >= test.pass_marks,
                feedback=att.feedback or "",
                graded_at=att.graded_at,
            )
        )
    return results


@router.get("/student/tests/{test_id}", response_model=StudentTestDetailOut)
def get_student_class_test(
    test_id: UUID,
    student: User = Depends(require_approved_student),
    db: Session = Depends(get_db),
) -> StudentTestDetailOut:
    test = svc.get_test_or_404(db, test_id)
    if test.status != "published":
        raise NotFoundError("Class test not available")
    attempt = db.scalar(
        select(ClassTestAttempt).where(
            ClassTestAttempt.test_id == test.id,
            ClassTestAttempt.user_id == student.id,
        )
    )
    return svc.serialize_student_test_detail(test, attempt)


@router.post("/student/tests/{test_id}/unlock", response_model=StudentTestDetailOut)
def unlock_student_class_test(
    test_id: UUID,
    payload: StudentTestUnlockRequest,
    student: User = Depends(require_approved_student),
    db: Session = Depends(get_db),
) -> StudentTestDetailOut:
    test = svc.get_test_or_404(db, test_id)
    if test.status != "published":
        raise NotFoundError("Class test not available")

    # Already unlocked earlier? Resume seamlessly without asking for expired code!
    existing = db.scalar(
        select(ClassTestAttempt).where(
            ClassTestAttempt.test_id == test.id,
            ClassTestAttempt.user_id == student.id,
        )
    )
    if existing is not None:
        return svc.serialize_student_test_detail(test, existing)

    rate_key = f"{student.id}:{test.id}"
    _check_unlock_rate_limit(rate_key)

    now = utcnow()
    submitted_hash = svc.hash_unlock_code(test.id, payload.code)
    matched = False
    for c in test.unlock_codes:
        if c.is_active and ensure_aware(c.expires_at) > now:
            if hmac.compare_digest(c.code_hash, submitted_hash):
                matched = True
                break

    if not matched:
        _record_failed_unlock(rate_key)
        raise AppError(
            "Invalid or expired unlock code. Ask your faculty for the active code.",
            status_code=403,
            code="INVALID_UNLOCK_CODE",
        )

    _clear_failed_unlock(rate_key)
    attempt = ClassTestAttempt(
        test_id=test.id,
        user_id=student.id,
        started_at=now,
        ends_at=now + timedelta(minutes=test.duration_minutes),
        status="in_progress",
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)
    return svc.serialize_student_test_detail(test, attempt)


@router.post("/student/tests/{test_id}/submit", response_model=StudentTestDetailOut)
async def submit_student_class_test(
    test_id: UUID,
    file: UploadFile = File(...),
    note: str = Form(default=""),
    student: User = Depends(require_approved_student),
    db: Session = Depends(get_db),
) -> StudentTestDetailOut:
    test = svc.get_test_or_404(db, test_id)
    attempt = db.scalar(
        select(ClassTestAttempt).where(
            ClassTestAttempt.test_id == test.id,
            ClassTestAttempt.user_id == student.id,
        )
    )
    if attempt is None:
        raise AppError(
            "Please unlock this test with the faculty code first.",
            status_code=403,
            code="TEST_LOCKED",
        )
    if attempt.status in ("submitted", "auto_submitted", "graded"):
        raise AppError(
            "You have already submitted this test.",
            status_code=409,
            code="ALREADY_SUBMITTED",
        )

    now = utcnow()
    # Allow 60 seconds grace window for slow classroom Wi-Fi during upload
    is_auto_late = now > ensure_aware(attempt.ends_at) + timedelta(seconds=60)
    if is_auto_late:
        raise AppError(
            "Test time has ended. Ask your faculty if you had a technical issue.",
            status_code=403,
            code="TEST_TIME_EXPIRED",
        )

    original_name, stored_name, size_bytes, mime_type = await storage_service.save_upload(file)
    if attempt.submission_path:
        storage_service.delete_file(attempt.submission_path)
    attempt.submission_filename = original_name
    attempt.submission_path = stored_name
    attempt.submission_size_bytes = size_bytes
    attempt.submission_content_type = mime_type
    attempt.student_note = note.strip()[:1000]
    attempt.submitted_at = now
    attempt.status = "auto_submitted" if now > ensure_aware(attempt.ends_at) else "submitted"
    db.commit()
    db.refresh(attempt)
    return svc.serialize_student_test_detail(test, attempt)
