from collections import defaultdict
from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import ensure_aware, utcnow
from app.models.auth import StudentLessonProgress, StudentQuizAttempt, User
from app.models.content import Lesson, Quiz
from app.models.course import Course, CourseDay
from app.schemas.auth import (
    ActivityItemOut,
    DailyPointOut, 
    LeaderboardRowOut,
    StudentActivityOut,
    StudentMeOut,
)


def compute_streak_from_dates(dates: list[datetime]) -> int:
    if not dates:
        return 0
    unique_days = sorted({ensure_aware(d).date() for d in dates}, reverse=True)
    today = utcnow().date()
    if unique_days[0] < today - timedelta(days=1):
        return 0
    streak = 1
    current = unique_days[0]
    for day in unique_days[1:]:
        if day == current - timedelta(days=1):
            streak += 1
            current = day
        else:
            break
    return streak


def get_student_stats(db: Session, user_id: UUID) -> tuple[int, int, list[str], list[str]]:
    lesson_rows = db.execute(
        select(
            StudentLessonProgress.lesson_id,
            StudentLessonProgress.points_awarded,
            StudentLessonProgress.completed_at,
        ).where(StudentLessonProgress.user_id == user_id)
    ).all()

    quiz_rows = db.execute(
        select(
            StudentQuizAttempt.quiz_id,
            StudentQuizAttempt.points_awarded,
            StudentQuizAttempt.created_at,
        ).where(StudentQuizAttempt.user_id == user_id)
    ).all()

    total_points = sum(r.points_awarded for r in lesson_rows) + sum(r.points_awarded for r in quiz_rows)
    dates = [r.completed_at for r in lesson_rows] + [r.created_at for r in quiz_rows]
    streak = compute_streak_from_dates(dates)
    completed_lesson_ids = [str(r.lesson_id) for r in lesson_rows]
    completed_quiz_ids = sorted({str(r.quiz_id) for r in quiz_rows if r.points_awarded > 0 or True})
    return total_points, streak, completed_lesson_ids, completed_quiz_ids


def serialize_student_me(db: Session, user: User) -> StudentMeOut:
    points, streak, completed_lessons, completed_quizzes = get_student_stats(db, user.id)
    return StudentMeOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        avatar_url=user.avatar_url,
        whatsapp_number=user.whatsapp_number,
        whatsapp_verified=user.whatsapp_verified_at is not None,
        whatsapp_opt_in=user.whatsapp_opt_in,
        occupation=user.occupation,
        college=user.college,
        city=user.city,
        profile_completed=user.profile_completed,
        approval_status=user.approval_status,  # type: ignore[arg-type]
        rejection_reason=user.rejection_reason,
        points=points,
        streak=streak,
        completed_lesson_ids=completed_lessons,
        completed_quiz_ids=completed_quizzes,
        created_at=user.created_at,
    )


def get_student_activity(db: Session, user_id: UUID) -> StudentActivityOut:
    lesson_rows = db.execute(
        select(StudentLessonProgress, Lesson, CourseDay, Course)
        .join(Lesson, Lesson.id == StudentLessonProgress.lesson_id)
        .join(CourseDay, CourseDay.id == Lesson.course_day_id)
        .join(Course, Course.id == CourseDay.course_id)
        .where(StudentLessonProgress.user_id == user_id)
        .order_by(StudentLessonProgress.completed_at.desc())
    ).all()

    quiz_rows = db.execute(
        select(StudentQuizAttempt, Quiz, CourseDay, Course)
        .join(Quiz, Quiz.id == StudentQuizAttempt.quiz_id)
        .join(CourseDay, CourseDay.id == Quiz.course_day_id)
        .join(Course, Course.id == CourseDay.course_id)
        .where(StudentQuizAttempt.user_id == user_id)
        .order_by(StudentQuizAttempt.created_at.desc())
    ).all()

    items: list[ActivityItemOut] = []
    all_dates: list[datetime] = []
    daily_totals: dict = defaultdict(int)
    total_points = 0

    for prog, lesson, day, course in lesson_rows:
        total_points += prog.points_awarded
        dt = ensure_aware(prog.completed_at)
        all_dates.append(dt)
        daily_totals[dt.date()] += prog.points_awarded
        items.append(
            ActivityItemOut(
                id=f"lesson-{prog.id}",
                type="lesson",
                title=lesson.title,
                course_title=course.title,
                chapter_label=f"Day {day.day_number}",
                points=prog.points_awarded,
                created_at=dt,
            )
        )

    for att, quiz, day, course in quiz_rows:
        total_points += att.points_awarded
        dt = ensure_aware(att.created_at)
        all_dates.append(dt)
        daily_totals[dt.date()] += att.points_awarded
        items.append(
            ActivityItemOut(
                id=f"quiz-{att.id}",
                type="quiz",
                title=quiz.title,
                course_title=course.title,
                chapter_label=f"Day {day.day_number}",
                points=att.points_awarded,
                score_percent=att.score_percent,
                created_at=dt,
            )
        )

    items.sort(key=lambda x: x.created_at, reverse=True)
    today = utcnow().date()
    weekly_points: list[DailyPointOut] = []
    for offset in range(6, -1, -1):
        d = today - timedelta(days=offset)
        weekly_points.append(
            DailyPointOut(day=d.strftime("%a"), points=daily_totals.get(d, 0))
        )

    return StudentActivityOut(
        total_points=total_points,
        streak=compute_streak_from_dates(all_dates),
        completed_count=len(lesson_rows) + len({att.quiz_id for att, _, _, _ in quiz_rows}),
        weekly_points=weekly_points,
        items=items[:50],
    )


def get_leaderboard(db: Session, current_user_id: UUID, period: str = "weekly") -> list[LeaderboardRowOut]:
    users = db.scalars(
        select(User).where(User.approval_status == "approved")
    ).all()

    cutoff = utcnow() - timedelta(days=7) if period == "weekly" else datetime(2000, 1, 1, tzinfo=timezone.utc)

    lesson_pts_map: dict[UUID, int] = dict(
        db.execute(
            select(
                StudentLessonProgress.user_id,
                func.coalesce(func.sum(StudentLessonProgress.points_awarded), 0),
            )
            .where(StudentLessonProgress.completed_at >= cutoff)
            .group_by(StudentLessonProgress.user_id)
        ).all()
    )
    quiz_pts_map: dict[UUID, int] = dict(
        db.execute(
            select(
                StudentQuizAttempt.user_id,
                func.coalesce(func.sum(StudentQuizAttempt.points_awarded), 0),
            )
            .where(StudentQuizAttempt.created_at >= cutoff)
            .group_by(StudentQuizAttempt.user_id)
        ).all()
    )

    all_lesson_dates = db.execute(
        select(StudentLessonProgress.user_id, StudentLessonProgress.completed_at)
    ).all()
    all_quiz_dates = db.execute(
        select(StudentQuizAttempt.user_id, StudentQuizAttempt.created_at)
    ).all()
    dates_by_user: dict[UUID, list[datetime]] = defaultdict(list)
    for uid, dt in all_lesson_dates:
        dates_by_user[uid].append(dt)
    for uid, dt in all_quiz_dates:
        dates_by_user[uid].append(dt)

    ranked = []
    for u in users:
        pts = int(lesson_pts_map.get(u.id, 0)) + int(quiz_pts_map.get(u.id, 0))
        streak = compute_streak_from_dates(dates_by_user.get(u.id, []))
        ranked.append((u, pts, streak))

    ranked.sort(key=lambda item: (-item[1], -item[2], item[0].full_name.lower()))
    return [
        LeaderboardRowOut(
            rank=idx,
            user_id=u.id,
            full_name=u.full_name,
            college=u.college,
            city=u.city,
            avatar_url=u.avatar_url,
            points=pts,
            streak=streak,
            is_current_user=(u.id == current_user_id),
        )
        for idx, (u, pts, streak) in enumerate(ranked[:100], start=1)
    ]
