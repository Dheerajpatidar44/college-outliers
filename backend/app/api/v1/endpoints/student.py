from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import require_approved_student
from app.core.exceptions import NotFoundError
from app.core.security import utcnow
from app.db.session import get_db
from app.models.auth import StudentLessonProgress, StudentQuizAttempt, User
from app.models.class_test import ClassTest, ClassTestAttempt
from app.models.content import Lesson, Quiz
from app.models.course import Course, CourseDay
from app.models.project import CourseProject
from app.schemas.auth import (
    LeaderboardResponseOut,
    LessonCompleteResponse,
    StudentActivityOut,
    StudentSearchItemOut,
    StudentSearchResponseOut,
)
from app.schemas.class_test import StudentTestSummaryOut
from app.services import class_test_service as test_svc
from app.schemas.content import (
    GradedQuestionResult,
    StudentQuizSavedAttemptOut,
    StudentQuizSubmitRequest,
    StudentQuizSubmitResponse,
)
from app.schemas.course import StudentCourseCardOut, StudentCourseDetailOut
from app.services import course_service, progress_service, quiz_service
from app.services.material_service import serialize_student_course_detail

router = APIRouter(
    prefix="/student",
    tags=["student"],
    dependencies=[Depends(require_approved_student)],
)


@router.get("/courses", response_model=list[StudentCourseCardOut])
def list_published_courses(
    category: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[StudentCourseCardOut]:
    stmt = (
        select(Course)
        .where(Course.status == "published")
        .options(selectinload(Course.days))
        .order_by(Course.created_at.desc())
    )
    if category and category.lower() != "all":
        stmt = stmt.where(Course.category == category)

    courses = list(db.scalars(stmt).all())
    return [
        StudentCourseCardOut(
            id=course.id,
            slug=course.slug,
            title=course.title,
            category=course.category,
            level=course.level,
            description=course.description,
            published_days_count=sum(1 for d in course.days if d.status == "published"),
        )
        for course in courses
    ]


@router.get("/courses/{slug}", response_model=StudentCourseDetailOut)
def get_published_course_detail(
    slug: str,
    student: User = Depends(require_approved_student),
    db: Session = Depends(get_db),
) -> StudentCourseDetailOut:
    course = course_service.get_published_course_by_slug(db, slug)

    # Single query to restore this student's latest saved quiz attempts across the course
    quiz_map = {
        quiz.id: quiz
        for day in course.days
        if day.status == "published"
        for quiz in day.quizzes
    }
    attempts_by_quiz: dict[UUID, StudentQuizSavedAttemptOut] = {}
    if quiz_map:
        rows = list(
            db.scalars(
                select(StudentQuizAttempt)
                .where(
                    StudentQuizAttempt.user_id == student.id,
                    StudentQuizAttempt.quiz_id.in_(list(quiz_map.keys())),
                )
                .order_by(StudentQuizAttempt.created_at.desc())
            ).all()
        )
        attempt_counts: dict[UUID, int] = {}
        latest_rows: dict[UUID, StudentQuizAttempt] = {}
        for row in rows:
            attempt_counts[row.quiz_id] = attempt_counts.get(row.quiz_id, 0) + 1
            if row.quiz_id not in latest_rows:
                latest_rows[row.quiz_id] = row

        for qid, attempt in latest_rows.items():
            quiz = quiz_map[qid]
            questions = sorted(quiz.questions, key=lambda q: q.order_index)
            total = len(questions)
            if total == 0:
                continue
            saved_answers: dict[str, int] = {
                str(k): int(v) for k, v in (attempt.answers_json or {}).items()
            }
            base_pts = quiz.points // total
            remainder = quiz.points % total
            results: list[GradedQuestionResult] = []
            correct_count = 0
            points_scored = 0
            for idx, q in enumerate(questions):
                q_pts = base_pts + (1 if idx < remainder else 0)
                selected = saved_answers.get(str(q.id))
                is_correct = (
                    selected is not None
                    and q.correct_index is not None
                    and selected == q.correct_index
                )
                earned = q_pts if is_correct else 0
                if is_correct:
                    correct_count += 1
                    points_scored += earned
                results.append(
                    GradedQuestionResult(
                        question_id=q.id,
                        selected_index=selected,
                        correct_index=q.correct_index,
                        is_correct=is_correct,
                        points_earned=earned,
                        explanation=q.explanation or "",
                    )
                )

            wrong_count = total - correct_count
            score_pct = round((correct_count / total) * 100)
            is_retake = attempt_counts.get(qid, 1) > 1
            attempts_by_quiz[qid] = StudentQuizSavedAttemptOut(
                quiz_id=qid,
                total_questions=total,
                correct_count=correct_count,
                wrong_count=wrong_count,
                score_percent=score_pct,
                points_total=quiz.points,
                points_earned=attempt.points_awarded if not is_retake else points_scored,
                results=results,
                answers=saved_answers,
                was_already_done=is_retake,
                submitted_at=attempt.created_at,
            )

    # Fetch published class tests metadata + this student's attempt status (ZERO paper/file leakage!)
    day_ids = [d.id for d in course.days if d.status == "published"]
    tests_by_day: dict[UUID, list[StudentTestSummaryOut]] = {}
    if day_ids:
        published_tests = list(
            db.scalars(
                select(ClassTest)
                .where(ClassTest.course_day_id.in_(day_ids), ClassTest.status == "published")
                .order_by(ClassTest.created_at.asc())
            ).all()
        )
        test_ids = [t.id for t in published_tests]
        attempt_by_test: dict[UUID, ClassTestAttempt] = {}
        if test_ids:
            for att in db.scalars(
                select(ClassTestAttempt).where(
                    ClassTestAttempt.user_id == student.id,
                    ClassTestAttempt.test_id.in_(test_ids),
                )
            ).all():
                attempt_by_test[att.test_id] = att
        for t in published_tests:
            tests_by_day.setdefault(t.course_day_id, []).append(
                test_svc.serialize_student_test_summary(t, attempt_by_test.get(t.id))
            )

    return serialize_student_course_detail(
        course,
        attempts_by_quiz=attempts_by_quiz,
        tests_by_day=tests_by_day,
    )


@router.post("/lessons/{lesson_id}/complete", response_model=LessonCompleteResponse)
def complete_lesson(
    lesson_id: UUID,
    student: User = Depends(require_approved_student),
    db: Session = Depends(get_db),
) -> LessonCompleteResponse:
    lesson = db.scalar(select(Lesson).where(Lesson.id == lesson_id))
    if lesson is None:
        raise NotFoundError("Lesson not found")

    existing = db.scalar(
        select(StudentLessonProgress).where(
            StudentLessonProgress.user_id == student.id,
            StudentLessonProgress.lesson_id == lesson.id,
        )
    )
    if existing:
        points, streak, _, _ = progress_service.get_student_stats(db, student.id)
        return LessonCompleteResponse(
            lesson_id=lesson.id,
            already_completed=True,
            points_awarded=0,
            total_points=points,
            streak=streak,
        )

    db.add(
        StudentLessonProgress(
            user_id=student.id,
            lesson_id=lesson.id,
            points_awarded=lesson.points,
            completed_at=utcnow(),
        )
    )
    db.commit()
    points, streak, _, _ = progress_service.get_student_stats(db, student.id)
    return LessonCompleteResponse(
        lesson_id=lesson.id,
        already_completed=False,
        points_awarded=lesson.points,
        total_points=points,
        streak=streak,
    )


@router.post("/quizzes/{quiz_id}/submit", response_model=StudentQuizSubmitResponse)
def submit_quiz(
    quiz_id: UUID,
    payload: StudentQuizSubmitRequest,
    student: User = Depends(require_approved_student),
    db: Session = Depends(get_db),
) -> StudentQuizSubmitResponse:
    result = quiz_service.grade_quiz_submission(db, quiz_id, payload)

    # Award points only on the FIRST attempt to prevent farming/double points
    previous = db.scalar(
        select(StudentQuizAttempt.id).where(
            StudentQuizAttempt.user_id == student.id,
            StudentQuizAttempt.quiz_id == quiz_id,
        )
    )
    awarded = result.points_earned if previous is None else 0

    db.add(
        StudentQuizAttempt(
            user_id=student.id,
            quiz_id=quiz_id,
            answers_json=payload.answers,
            correct_count=result.correct_count,
            total_questions=result.total_questions,
            score_percent=result.score_percent,
            points_awarded=awarded,
            created_at=utcnow(),
        )
    )
    db.commit()

    return result.model_copy(update={"points_earned": awarded})


@router.get("/activity", response_model=StudentActivityOut)
def get_my_activity(
    range: str = Query(default="weekly", pattern="^(weekly|monthly|90d|all)$"),
    item_type: str = Query(default="all", pattern="^(all|lesson|quiz)$"),
    limit: int = Query(default=15, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    student: User = Depends(require_approved_student),
    db: Session = Depends(get_db),
) -> StudentActivityOut:
    return progress_service.get_student_activity(
        db,
        student.id,
        range_key=range,
        item_type=item_type,
        limit=limit,
        offset=offset,
    )


@router.get("/leaderboard", response_model=LeaderboardResponseOut)
def get_student_leaderboard(
    period: str = Query(default="weekly"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    student: User = Depends(require_approved_student),
    db: Session = Depends(get_db),
) -> LeaderboardResponseOut:
    safe_period = "allTime" if period == "allTime" else "weekly"
    return progress_service.get_leaderboard(
        db,
        student.id,
        period=safe_period,
        page=page,
        page_size=page_size,
    )


@router.get("/search", response_model=StudentSearchResponseOut)
def search_student_content(
    q: str = Query(default="", max_length=120),
    db: Session = Depends(get_db),
) -> StudentSearchResponseOut:
    term = q.strip()
    if len(term) < 2:
        return StudentSearchResponseOut(query=term, results=[])

    pattern = f"%{term}%"
    results: list[StudentSearchItemOut] = []

    courses = db.scalars(
        select(Course)
        .where(
            Course.status == "published",
            (Course.title.ilike(pattern))
            | (Course.category.ilike(pattern))
            | (Course.description.ilike(pattern)),
        )
        .order_by(Course.title.asc())
        .limit(5)
    ).all()
    for c in courses:
        results.append(
            StudentSearchItemOut(
                id=str(c.id),
                type="course",
                title=c.title,
                subtitle=f"{c.category} · {c.level}",
                href=f"/courses/{c.slug}",
            )
        )

    lesson_rows = db.execute(
        select(Lesson, CourseDay, Course)
        .join(CourseDay, CourseDay.id == Lesson.course_day_id)
        .join(Course, Course.id == CourseDay.course_id)
        .where(
            Course.status == "published",
            CourseDay.status == "published",
            (Lesson.title.ilike(pattern)) | (CourseDay.title.ilike(pattern)),
        )
        .order_by(Course.title.asc(), CourseDay.day_number.asc(), Lesson.order_index.asc())
        .limit(6)
    ).all()
    for lesson, day, course in lesson_rows:
        results.append(
            StudentSearchItemOut(
                id=str(lesson.id),
                type="lesson",
                title=lesson.title,
                subtitle=f"{course.title} · Day {day.day_number}",
                href=f"/courses/{course.slug}?item={lesson.id}",
            )
        )

    quiz_rows = db.execute(
        select(Quiz, CourseDay, Course)
        .join(CourseDay, CourseDay.id == Quiz.course_day_id)
        .join(Course, Course.id == CourseDay.course_id)
        .where(
            Course.status == "published",
            CourseDay.status == "published",
            Quiz.title.ilike(pattern),
        )
        .order_by(Course.title.asc(), CourseDay.day_number.asc())
        .limit(4)
    ).all()
    for quiz, day, course in quiz_rows:
        results.append(
            StudentSearchItemOut(
                id=str(quiz.id),
                type="quiz",
                title=quiz.title,
                subtitle=f"{course.title} · Day {day.day_number} · Quiz",
                href=f"/courses/{course.slug}?item={quiz.id}",
            )
        )

    test_rows = db.execute(
        select(ClassTest, CourseDay, Course)
        .join(CourseDay, CourseDay.id == ClassTest.course_day_id)
        .join(Course, Course.id == CourseDay.course_id)
        .where(
            Course.status == "published",
            CourseDay.status == "published",
            ClassTest.status == "published",
            (ClassTest.title.ilike(pattern)) | (ClassTest.set_label.ilike(pattern)),
        )
        .order_by(Course.title.asc(), CourseDay.day_number.asc())
        .limit(4)
    ).all()
    for test, day, course in test_rows:
        results.append(
            StudentSearchItemOut(
                id=str(test.id),
                type="class_test",
                title=f"{test.title} ({test.set_label})",
                subtitle=f"{course.title} · Day {day.day_number} · Class Test",
                href=f"/courses/{course.slug}?item={test.id}",
            )
        )

    project_rows = db.execute(
        select(CourseProject, Course)
        .join(Course, Course.id == CourseProject.course_id)
        .where(
            Course.status == "published",
            CourseProject.status == "published",
            (CourseProject.title.ilike(pattern)) | (CourseProject.description.ilike(pattern)),
        )
        .order_by(CourseProject.order_index.asc(), CourseProject.title.asc())
        .limit(5)
    ).all()
    for proj, course in project_rows:
        results.append(
            StudentSearchItemOut(
                id=str(proj.id),
                type="project",
                title=proj.title,
                subtitle=f"{course.title} · Real World Project",
                href=f"/projects/{proj.id}",
            )
        )

    return StudentSearchResponseOut(query=term, results=results)
