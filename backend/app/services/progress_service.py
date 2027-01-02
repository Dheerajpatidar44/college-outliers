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
    LeaderboardResponseOut,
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


def get_student_activity(
    db: Session,
    user_id: UUID,
    range_key: str = "weekly",
    item_type: str = "all",
    limit: int = 15,
    offset: int = 0,
) -> StudentActivityOut:
    safe_range = range_key if range_key in ("weekly", "monthly", "90d", "all") else "weekly"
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
    daily_lessons: dict = defaultdict(int)
    daily_quizzes: dict = defaultdict(int)
    total_points = 0

    for prog, lesson, day, course in lesson_rows:
        total_points += prog.points_awarded
        dt = ensure_aware(prog.completed_at)
        d = dt.date()
        all_dates.append(dt)
        daily_totals[d] += prog.points_awarded
        daily_lessons[d] += 1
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
        d = dt.date()
        all_dates.append(dt)
        daily_totals[d] += att.points_awarded
        daily_quizzes[d] += 1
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
    buckets: list[DailyPointOut] = []
    period_active_days = 0
    total_span_days = 7

    if safe_range == "weekly":
        total_span_days = 7
        for offset in range(6, -1, -1):
            d = today - timedelta(days=offset)
            pts = int(daily_totals.get(d, 0))
            if pts > 0 or daily_lessons.get(d, 0) > 0 or daily_quizzes.get(d, 0) > 0:
                period_active_days += 1
            buckets.append(
                DailyPointOut(
                    day=d.strftime("%a"),
                    date_label=d.strftime("%d %b %Y"),
                    points=pts,
                    lessons=int(daily_lessons.get(d, 0)),
                    quizzes=int(daily_quizzes.get(d, 0)),
                )
            )
    elif safe_range == "monthly":
        total_span_days = 30
        for offset in range(29, -1, -1):
            d = today - timedelta(days=offset)
            pts = int(daily_totals.get(d, 0))
            if pts > 0 or daily_lessons.get(d, 0) > 0 or daily_quizzes.get(d, 0) > 0:
                period_active_days += 1
            buckets.append(
                DailyPointOut(
                    day=d.strftime("%d %b"),
                    date_label=d.strftime("%a, %d %b %Y"),
                    points=pts,
                    lessons=int(daily_lessons.get(d, 0)),
                    quizzes=int(daily_quizzes.get(d, 0)),
                )
            )
    elif safe_range == "90d":
        total_span_days = 84
        # 12 rolling 7-day weeks ending today
        for w in range(11, -1, -1):
            end_d = today - timedelta(days=w * 7)
            start_d = end_d - timedelta(days=6)
            w_pts = w_lessons = w_quizzes = 0
            cur = start_d
            while cur <= end_d:
                p = int(daily_totals.get(cur, 0))
                l_cnt = int(daily_lessons.get(cur, 0))
                q_cnt = int(daily_quizzes.get(cur, 0))
                w_pts += p
                w_lessons += l_cnt
                w_quizzes += q_cnt
                if p > 0 or l_cnt > 0 or q_cnt > 0:
                    period_active_days += 1
                cur += timedelta(days=1)
            buckets.append(
                DailyPointOut(
                    day=start_d.strftime("%d %b"),
                    date_label=f"{start_d.strftime('%d %b')} – {end_d.strftime('%d %b %Y')}",
                    points=w_pts,
                    lessons=w_lessons,
                    quizzes=w_quizzes,
                )
            )
    else:
        # All time: monthly buckets (at least last 6 months for a balanced chart)
        month_totals: dict[tuple[int, int], int] = defaultdict(int)
        month_lessons: dict[tuple[int, int], int] = defaultdict(int)
        month_quizzes: dict[tuple[int, int], int] = defaultdict(int)
        for d, p in daily_totals.items():
            key = (d.year, d.month)
            month_totals[key] += int(p)
            if p > 0:
                period_active_days += 1
        for d, c in daily_lessons.items():
            month_lessons[(d.year, d.month)] += int(c)
        for d, c in daily_quizzes.items():
            month_quizzes[(d.year, d.month)] += int(c)

        end_y, end_m = today.year, today.month
        # Earliest month: min 5 months back
        start_total = (end_y * 12 + (end_m - 1)) - 5
        if all_dates:
            earliest = min(d.date() for d in all_dates)
            start_total = min(start_total, earliest.year * 12 + (earliest.month - 1))
        end_total = end_y * 12 + (end_m - 1)
        total_span_days = max(30, (end_total - start_total + 1) * 30)

        for m_idx in range(start_total, end_total + 1):
            y, m0 = divmod(m_idx, 12)
            m = m0 + 1
            sample_d = datetime(y, m, 1, tzinfo=timezone.utc).date()
            key = (y, m)
            buckets.append(
                DailyPointOut(
                    day=sample_d.strftime("%b '%y"),
                    date_label=sample_d.strftime("%B %Y"),
                    points=month_totals.get(key, 0),
                    lessons=month_lessons.get(key, 0),
                    quizzes=month_quizzes.get(key, 0),
                )
            )

    period_points = sum(b.points for b in buckets)
    best_bucket = max(buckets, key=lambda b: b.points, default=None)
    best_points = best_bucket.points if best_bucket and best_bucket.points > 0 else 0
    best_label = best_bucket.day if best_bucket and best_bucket.points > 0 else "—"
    avg_points = round(period_points / len(buckets)) if buckets else 0

    safe_item_type = item_type if item_type in ("all", "lesson", "quiz") else "all"
    filtered_items = (
        items
        if safe_item_type == "all"
        else [item for item in items if item.type == safe_item_type]
    )
    safe_offset = max(0, offset)
    safe_limit = max(1, min(limit, 200))
    page_items = filtered_items[safe_offset : safe_offset + safe_limit]
    items_total = len(filtered_items)

    return StudentActivityOut(
        range=safe_range,  # type: ignore[arg-type]
        total_points=total_points,
        period_points=period_points,
        active_days=period_active_days,
        total_days=total_span_days,
        best_label=best_label,
        best_points=best_points,
        avg_points=avg_points,
        streak=compute_streak_from_dates(all_dates),
        completed_count=len(lesson_rows) + len({att.quiz_id for att, _, _, _ in quiz_rows}),
        weekly_points=buckets,
        items=page_items,
        items_total=items_total,
        has_more=(safe_offset + len(page_items)) < items_total,
    )


def _to_leaderboard_row(
    idx: int,
    u: User,
    pts: int,
    streak: int,
    current_user_id: UUID,
) -> LeaderboardRowOut:
    return LeaderboardRowOut(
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


def get_leaderboard(
    db: Session,
    current_user_id: UUID,
    period: str = "weekly",
    page: int = 1,
    page_size: int = 25,
) -> LeaderboardResponseOut:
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

    total_participants = len(ranked)
    safe_page_size = max(1, min(page_size, 100))
    total_pages = max(1, (total_participants + safe_page_size - 1) // safe_page_size)
    safe_page = max(1, min(page, total_pages))

    start_idx = (safe_page - 1) * safe_page_size
    end_idx = start_idx + safe_page_size
    entries = [
        _to_leaderboard_row(idx, u, pts, streak, current_user_id)
        for idx, (u, pts, streak) in enumerate(ranked[start_idx:end_idx], start=start_idx + 1)
    ]

    my_rank: LeaderboardRowOut | None = None
    for idx, (u, pts, streak) in enumerate(ranked, start=1):
        if u.id == current_user_id:
            my_rank = _to_leaderboard_row(idx, u, pts, streak, current_user_id)
            break

    return LeaderboardResponseOut(
        entries=entries,
        my_rank=my_rank,
        total_participants=total_participants,
        page=safe_page,
        page_size=safe_page_size,
        total_pages=total_pages,
    )
