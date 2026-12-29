import re
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import ConflictError, NotFoundError
from app.models.content import Lesson, Quiz
from app.models.course import Course, CourseDay
from app.models.material import CourseMaterial
from app.schemas.course import (
    CourseCreate,
    CourseDayCreate,
    CourseDayUpdate,
    CourseSummaryOut,
    CourseUpdate,
)


def slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower().strip()).strip("-")
    return slug or "course"


def generate_unique_slug(db: Session, title: str) -> str:
    base = slugify(title)
    candidate = base
    counter = 2
    while db.scalar(select(Course.id).where(Course.slug == candidate)) is not None:
        candidate = f"{base}-{counter}"
        counter += 1
    return candidate


def get_course_or_404(db: Session, course_id: UUID, load_tree: bool = False) -> Course:
    stmt = select(Course).where(Course.id == course_id)
    if load_tree:
        stmt = stmt.options(
            selectinload(Course.days).selectinload(CourseDay.lessons),
            selectinload(Course.days).selectinload(CourseDay.quizzes).selectinload(Quiz.questions),
            selectinload(Course.days).selectinload(CourseDay.materials),
            selectinload(Course.materials),
        )
    course = db.scalar(stmt)
    if course is None:
        raise NotFoundError("Course not found")
    return course


def get_published_course_by_slug(db: Session, slug: str) -> Course:
    stmt = (
        select(Course)
        .where(Course.slug == slug, Course.status == "published")
        .options(
            selectinload(Course.days).selectinload(CourseDay.lessons),
            selectinload(Course.days).selectinload(CourseDay.quizzes).selectinload(Quiz.questions),
            selectinload(Course.days).selectinload(CourseDay.materials),
        )
    )
    course = db.scalar(stmt)
    if course is None:
        raise NotFoundError("Published course not found")
    return course


def list_courses_with_counts(
    db: Session,
    category: str | None = None,
    status: str | None = None,
    query: str | None = None,
) -> list[CourseSummaryOut]:
    stmt = (
        select(Course)
        .options(
            selectinload(Course.days).selectinload(CourseDay.lessons),
            selectinload(Course.days).selectinload(CourseDay.quizzes),
            selectinload(Course.materials),
        )
        .order_by(Course.created_at.desc())
    )
    if category and category.lower() != "all":
        stmt = stmt.where(Course.category == category)
    if status:
        stmt = stmt.where(Course.status == status)
    if query and query.strip():
        like = f"%{query.strip()}%"
        stmt = stmt.where(Course.title.ilike(like) | Course.description.ilike(like))

    courses = list(db.scalars(stmt).all())
    summaries: list[CourseSummaryOut] = []
    for course in courses:
        lessons_count = sum(len(day.lessons) for day in course.days)
        quizzes_count = sum(len(day.quizzes) for day in course.days)
        published_days = sum(1 for day in course.days if day.status == "published")
        summaries.append(
            CourseSummaryOut(
                id=course.id,
                slug=course.slug,
                title=course.title,
                category=course.category,
                level=course.level,
                description=course.description,
                status=course.status,  # type: ignore[arg-type]
                total_days=course.total_days,
                days_count=len(course.days),
                published_days_count=published_days,
                lessons_count=lessons_count,
                quizzes_count=quizzes_count,
                materials_count=len(course.materials),
                created_at=course.created_at,
                updated_at=course.updated_at,
            )
        )
    return summaries


def create_course(db: Session, payload: CourseCreate) -> Course:
    course = Course(
        slug=generate_unique_slug(db, payload.title),
        title=payload.title.strip(),
        category=payload.category.strip(),
        level=payload.level.strip(),
        description=payload.description.strip(),
        status=payload.status,
        total_days=payload.total_days,
    )
    db.add(course)
    db.flush()

    for day_num in range(1, payload.total_days + 1):
        db.add(
            CourseDay(
                course_id=course.id,
                day_number=day_num,
                title=f"Day {day_num}",
                status="draft",
            )
        )

    db.commit()
    return get_course_or_404(db, course.id, load_tree=True)


def update_course(db: Session, course_id: UUID, payload: CourseUpdate) -> Course:
    course = get_course_or_404(db, course_id)
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(course, key, value)
    db.commit()
    return get_course_or_404(db, course.id, load_tree=True)


def get_or_create_day(
    db: Session,
    course_id: UUID,
    day_number: int,
    default_title: str | None = None,
) -> CourseDay:
    existing = db.scalar(
        select(CourseDay).where(
            CourseDay.course_id == course_id,
            CourseDay.day_number == day_number,
        )
    )
    if existing:
        return existing

    day = CourseDay(
        course_id=course_id,
        day_number=day_number,
        title=default_title or f"Day {day_number}",
        status="draft",
    )
    db.add(day)
    db.flush()
    course = get_course_or_404(db, course_id)
    if day_number > course.total_days:
        course.total_days = day_number
    return day


def create_day(db: Session, course_id: UUID, payload: CourseDayCreate) -> CourseDay:
    course = get_course_or_404(db, course_id)
    existing = db.scalar(
        select(CourseDay.id).where(
            CourseDay.course_id == course_id,
            CourseDay.day_number == payload.day_number,
        )
    )
    if existing:
        raise ConflictError(f"Day {payload.day_number} already exists in this course")

    day = CourseDay(
        course_id=course_id,
        day_number=payload.day_number,
        title=payload.title.strip(),
        status=payload.status,
    )
    db.add(day)
    if payload.day_number > course.total_days:
        course.total_days = payload.day_number
    db.commit()
    db.refresh(day)
    return day


def update_day(db: Session, day_id: UUID, payload: CourseDayUpdate) -> CourseDay:
    day = db.scalar(select(CourseDay).where(CourseDay.id == day_id))
    if day is None:
        raise NotFoundError("Course day not found")
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(day, key, value)
    db.commit()
    db.refresh(day)
    return day
