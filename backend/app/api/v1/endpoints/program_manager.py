from collections import defaultdict
from datetime import datetime, timedelta
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import require_staff_roles
from app.core.exceptions import NotFoundError
from app.core.security import revoke_all_sessions_for_principal, utcnow
from app.db.session import get_db
from app.models.auth import StaffUser, StudentLessonProgress, StudentQuizAttempt, User
from app.models.content import Lesson, Quiz
from app.models.course import Course, CourseDay
from app.schemas.auth import (
    BulkApproveRequest,
    PMCourseReportOut,
    PMOverviewOut,
    PMStudentCountsOut,
    PMStudentListResponse,
    PMStudentRowOut,
    RejectStudentRequest,
)
from app.schemas.common import MessageResponse
from app.services.progress_service import compute_streak_from_dates
from app.services.whatsapp_service import send_whatsapp_status_alert

router = APIRouter(
    prefix="/program-manager",
    tags=["program-manager"],
    dependencies=[Depends(require_staff_roles("program_manager"))],
)


def _load_stats_map(
    db: Session, user_ids: list[UUID]
) -> dict[UUID, tuple[int, int, int]]:
    """Return {user_id: (points, streak, completed_count)} strictly for the current page."""
    if not user_ids:
        return {}
    lesson_rows = db.execute(
        select(
            StudentLessonProgress.user_id,
            StudentLessonProgress.points_awarded,
            StudentLessonProgress.completed_at,
        ).where(StudentLessonProgress.user_id.in_(user_ids))
    ).all()
    quiz_rows = db.execute(
        select(
            StudentQuizAttempt.user_id,
            StudentQuizAttempt.quiz_id,
            StudentQuizAttempt.points_awarded,
            StudentQuizAttempt.created_at,
        ).where(StudentQuizAttempt.user_id.in_(user_ids))
    ).all()

    pts: dict[UUID, int] = defaultdict(int)
    dates: dict[UUID, list[datetime]] = defaultdict(list)
    completed_lessons: dict[UUID, int] = defaultdict(int)
    completed_quizzes: dict[UUID, set[UUID]] = defaultdict(set)

    for uid, p, dt in lesson_rows:
        pts[uid] += int(p)
        dates[uid].append(dt)
        completed_lessons[uid] += 1

    for uid, qid, p, dt in quiz_rows:
        pts[uid] += int(p)
        dates[uid].append(dt)
        completed_quizzes[uid].add(qid)

    all_ids = set(pts) | set(dates) | set(completed_lessons) | set(completed_quizzes)
    return {
        uid: (
            pts.get(uid, 0),
            compute_streak_from_dates(dates.get(uid, [])),
            completed_lessons.get(uid, 0) + len(completed_quizzes.get(uid, set())),
        )
        for uid in all_ids
    }


def _serialize_pm_student(
    user: User, stats_map: dict[UUID, tuple[int, int, int]]
) -> PMStudentRowOut:
    points, streak, completed_count = stats_map.get(user.id, (0, 0, 0))
    return PMStudentRowOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        avatar_url=user.avatar_url,
        whatsapp_number=user.whatsapp_number,
        whatsapp_verified=user.whatsapp_verified_at is not None,
        occupation=user.occupation,
        college=user.college,
        city=user.city,
        profile_completed=user.profile_completed,
        approval_status=user.approval_status,  # type: ignore[arg-type]
        rejection_reason=user.rejection_reason,
        approved_at=user.approved_at,
        approved_by_name=user.approved_by.full_name if user.approved_by else None,
        points=points,
        streak=streak,
        completed_count=completed_count,
        created_at=user.created_at,
    )


@router.get("/overview", response_model=PMOverviewOut)
def get_pm_overview(db: Session = Depends(get_db)) -> PMOverviewOut:
    raw_counts = dict(
        db.execute(
            select(User.approval_status, func.count(User.id)).group_by(User.approval_status)
        ).all()
    )
    total_all = sum(int(v) for v in raw_counts.values())
    counts = PMStudentCountsOut(
        all=total_all,
        pending=int(raw_counts.get("pending", 0)),
        approved=int(raw_counts.get("approved", 0)),
        rejected=int(raw_counts.get("rejected", 0)),
        suspended=int(raw_counts.get("suspended", 0)),
    )

    week_ago = utcnow() - timedelta(days=7)
    active_lesson_users = set(
        db.scalars(
            select(StudentLessonProgress.user_id).where(
                StudentLessonProgress.completed_at >= week_ago
            )
        ).all()
    )
    active_quiz_users = set(
        db.scalars(
            select(StudentQuizAttempt.user_id).where(
                StudentQuizAttempt.created_at >= week_ago
            )
        ).all()
    )
    active_this_week = len(active_lesson_users | active_quiz_users)

    pending_users = db.scalars(
        select(User)
        .options(selectinload(User.approved_by))
        .where(User.approval_status == "pending")
        .order_by(User.created_at.desc())
        .limit(5)
    ).all()
    pending_stats = _load_stats_map(db, [u.id for u in pending_users])

    # Load all courses with days/lessons/quizzes counts in minimal queries
    courses = db.scalars(
        select(Course)
        .options(
            selectinload(Course.days).selectinload(CourseDay.lessons),
            selectinload(Course.days).selectinload(CourseDay.quizzes),
        )
        .order_by(Course.created_at.desc())
    ).all()

    all_lesson_rows = db.execute(
        select(StudentLessonProgress.lesson_id, StudentLessonProgress.user_id)
    ).all()
    all_quiz_rows = db.execute(
        select(
            StudentQuizAttempt.quiz_id,
            StudentQuizAttempt.user_id,
            StudentQuizAttempt.score_percent,
        )
    ).all()

    lessons_by_id: dict[UUID, set[UUID]] = defaultdict(set)
    for lid, uid in all_lesson_rows:
        lessons_by_id[lid].add(uid)

    quizzes_by_id: dict[UUID, list[tuple[UUID, int]]] = defaultdict(list)
    for qid, uid, score in all_quiz_rows:
        quizzes_by_id[qid].append((uid, int(score)))

    approved_count = max(1, counts.approved)
    course_reports: list[PMCourseReportOut] = []
    for c in courses:
        published_days = sum(1 for d in c.days if d.status == "published")
        lesson_ids = [l.id for d in c.days for l in d.lessons]
        quiz_ids = [q.id for d in c.days for q in d.quizzes]

        active_users: set[UUID] = set()
        lesson_completions = 0
        for lid in lesson_ids:
            u_set = lessons_by_id.get(lid, set())
            lesson_completions += len(u_set)
            active_users.update(u_set)

        quiz_scores: list[int] = []
        for qid in quiz_ids:
            attempts = quizzes_by_id.get(qid, [])
            for uid, score in attempts:
                active_users.add(uid)
                quiz_scores.append(score)

        denom = len(lesson_ids) * (len(active_users) if active_users else approved_count)
        avg_progress = (
            min(100, round((lesson_completions / denom) * 100)) if denom > 0 else 0
        )
        avg_quiz_score = (
            round(sum(quiz_scores) / len(quiz_scores)) if quiz_scores else 0
        )

        course_reports.append(
            PMCourseReportOut(
                id=c.id,
                slug=c.slug,
                title=c.title,
                category=c.category,
                level=c.level,
                status=c.status,  # type: ignore[arg-type]
                total_days=len(c.days),
                published_days=published_days,
                total_lessons=len(lesson_ids),
                total_quizzes=len(quiz_ids),
                active_students=len(active_users),
                lesson_completions=lesson_completions,
                quiz_attempts=len(quiz_scores),
                avg_progress_percent=avg_progress,
                avg_quiz_score_percent=avg_quiz_score,
            )
        )

    return PMOverviewOut(
        counts=counts,
        active_this_week=active_this_week,
        published_courses=sum(1 for c in courses if c.status == "published"),
        total_courses=len(courses),
        pending_preview=[_serialize_pm_student(u, pending_stats) for u in pending_users],
        courses=course_reports,
    )


@router.get("/students", response_model=PMStudentListResponse)
def list_students(
    status_filter: str = Query(default="all", alias="status"),
    q: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=5, le=100),
    db: Session = Depends(get_db),
) -> PMStudentListResponse:
    raw_counts = dict(
        db.execute(
            select(User.approval_status, func.count(User.id)).group_by(User.approval_status)
        ).all()
    )
    total_all = sum(int(v) for v in raw_counts.values())
    counts = PMStudentCountsOut(
        all=total_all,
        pending=int(raw_counts.get("pending", 0)),
        approved=int(raw_counts.get("approved", 0)),
        rejected=int(raw_counts.get("rejected", 0)),
        suspended=int(raw_counts.get("suspended", 0)),
    )

    filters = []
    if status_filter and status_filter != "all":
        filters.append(User.approval_status == status_filter)
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        filters.append(
            or_(
                User.full_name.ilike(pattern),
                User.email.ilike(pattern),
                User.whatsapp_number.ilike(pattern),
            )
        )

    total = int(
        db.scalar(select(func.count(User.id)).where(*filters)) or 0
        if filters
        else total_all
    )
    total_pages = max(1, (total + page_size - 1) // page_size)
    safe_page = min(page, total_pages)
    offset = (safe_page - 1) * page_size

    stmt = (
        select(User)
        .options(selectinload(User.approved_by))
        .where(*filters)
        .order_by(User.created_at.desc())
        .offset(offset)
        .limit(page_size)
    )
    students = db.scalars(stmt).all()
    stats_map = _load_stats_map(db, [u.id for u in students])
    return PMStudentListResponse(
        counts=counts,
        students=[_serialize_pm_student(u, stats_map) for u in students],
        total=total,
        page=safe_page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("/students/{user_id}/approve", response_model=PMStudentRowOut)
def approve_student(
    user_id: UUID,
    staff: StaffUser = Depends(require_staff_roles("program_manager")),
    db: Session = Depends(get_db),
) -> PMStudentRowOut:
    user = db.scalar(select(User).where(User.id == user_id).options(selectinload(User.approved_by)))
    if user is None:
        raise NotFoundError("Student not found")

    user.approval_status = "approved"
    user.rejection_reason = None
    user.approved_by_id = staff.id
    user.approved_at = utcnow()
    db.commit()
    db.refresh(user)

    send_whatsapp_status_alert(user.whatsapp_number, student_name=user.full_name, approved=True)
    return _serialize_pm_student(user, _load_stats_map(db, [user.id]))


@router.post("/students/{user_id}/reject", response_model=PMStudentRowOut)
def reject_student(
    user_id: UUID,
    payload: RejectStudentRequest,
    staff: StaffUser = Depends(require_staff_roles("program_manager")),
    db: Session = Depends(get_db),
) -> PMStudentRowOut:
    user = db.scalar(select(User).where(User.id == user_id).options(selectinload(User.approved_by)))
    if user is None:
        raise NotFoundError("Student not found")

    user.approval_status = "rejected"
    user.rejection_reason = payload.reason.strip() or "Please contact your Program Manager for details."
    user.approved_by_id = staff.id
    user.approved_at = utcnow()
    db.commit()
    db.refresh(user)

    send_whatsapp_status_alert(
        user.whatsapp_number,
        student_name=user.full_name,
        approved=False,
        reason=user.rejection_reason,
    )
    return _serialize_pm_student(user, _load_stats_map(db, [user.id]))


@router.post("/students/{user_id}/suspend", response_model=PMStudentRowOut)
def suspend_student(
    user_id: UUID,
    payload: RejectStudentRequest,
    staff: StaffUser = Depends(require_staff_roles("program_manager")),
    db: Session = Depends(get_db),
) -> PMStudentRowOut:
    user = db.scalar(select(User).where(User.id == user_id).options(selectinload(User.approved_by)))
    if user is None:
        raise NotFoundError("Student not found")

    user.approval_status = "suspended"
    user.rejection_reason = payload.reason.strip() or "Your account has been suspended by the Program Manager."
    user.approved_by_id = staff.id
    revoke_all_sessions_for_principal(db, "student", user.id)
    db.commit()
    db.refresh(user)

    return _serialize_pm_student(user, _load_stats_map(db, [user.id]))


@router.post("/students/bulk-approve", response_model=MessageResponse)
def bulk_approve_students(
    payload: BulkApproveRequest,
    staff: StaffUser = Depends(require_staff_roles("program_manager")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    now = utcnow()
    users = db.scalars(select(User).where(User.id.in_(payload.user_ids))).all()
    for user in users:
        user.approval_status = "approved"
        user.rejection_reason = None
        user.approved_by_id = staff.id
        user.approved_at = now
    db.commit()

    for user in users:
        send_whatsapp_status_alert(user.whatsapp_number, student_name=user.full_name, approved=True)
    return MessageResponse(message=f"Approved {len(users)} student(s).")
