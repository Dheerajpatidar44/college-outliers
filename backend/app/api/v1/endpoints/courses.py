from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_staff_roles
from app.core.exceptions import NotFoundError
from app.db.session import get_db
from app.models.course import CourseDay
from app.schemas.common import MessageResponse
from app.schemas.course import (
    CourseCreate,
    CourseDayCreate,
    CourseDayDetailOut,
    CourseDayUpdate,
    CourseDetailOut,
    CourseSummaryOut,
    CourseUpdate,
)
from app.services import course_service
from app.services.material_service import serialize_course_detail, serialize_material
from app.services.storage_service import storage_service

router = APIRouter(
    tags=["courses"],
    dependencies=[Depends(require_staff_roles("content_manager", "program_manager"))],
)


@router.get("/courses", response_model=list[CourseSummaryOut])
def list_courses(
    category: str | None = Query(default=None),
    course_status: str | None = Query(default=None, alias="status"),
    q: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[CourseSummaryOut]:
    return course_service.list_courses_with_counts(
        db=db,
        category=category,
        status=course_status,
        query=q,
    )


@router.post(
    "/courses",
    response_model=CourseDetailOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
def create_course(payload: CourseCreate, db: Session = Depends(get_db)) -> CourseDetailOut:
    course = course_service.create_course(db, payload)
    return serialize_course_detail(course)


@router.get("/courses/{course_id}", response_model=CourseDetailOut)
def get_course(course_id: UUID, db: Session = Depends(get_db)) -> CourseDetailOut:
    course = course_service.get_course_or_404(db, course_id, load_tree=True)
    return serialize_course_detail(course)


@router.patch(
    "/courses/{course_id}",
    response_model=CourseDetailOut,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
def update_course(
    course_id: UUID,
    payload: CourseUpdate,
    db: Session = Depends(get_db),
) -> CourseDetailOut:
    course = course_service.update_course(db, course_id, payload)
    return serialize_course_detail(course)


@router.delete(
    "/courses/{course_id}",
    response_model=MessageResponse,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
def delete_course(course_id: UUID, db: Session = Depends(get_db)) -> MessageResponse:
    course = course_service.get_course_or_404(db, course_id, load_tree=True)
    stored_files = [material.stored_filename for material in course.materials]
    db.delete(course)
    db.commit()
    for stored_name in stored_files:
        storage_service.delete_file(stored_name)
    return MessageResponse(message="Course deleted successfully")


@router.post(
    "/courses/{course_id}/publish-all",
    response_model=CourseDetailOut,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
def publish_course_and_ready_days(
    course_id: UUID,
    db: Session = Depends(get_db),
) -> CourseDetailOut:
    course = course_service.get_course_or_404(db, course_id, load_tree=True)
    course.status = "published"
    for day in course.days:
        if day.lessons or day.quizzes:
            day.status = "published"
    db.commit()
    refreshed = course_service.get_course_or_404(db, course_id, load_tree=True)
    return serialize_course_detail(refreshed)


@router.post(
    "/courses/{course_id}/days",
    response_model=CourseDayDetailOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
def add_course_day(
    course_id: UUID,
    payload: CourseDayCreate,
    db: Session = Depends(get_db),
) -> CourseDayDetailOut:
    day = course_service.create_day(db, course_id, payload)
    return CourseDayDetailOut(
        id=day.id,
        course_id=day.course_id,
        day_number=day.day_number,
        title=day.title,
        status=day.status,  # type: ignore[arg-type]
        lessons=[],
        quizzes=[],
        materials=[serialize_material(m) for m in day.materials],
        created_at=day.created_at,
        updated_at=day.updated_at,
    )


@router.patch(
    "/days/{day_id}",
    response_model=CourseDayDetailOut,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
def update_course_day(
    day_id: UUID,
    payload: CourseDayUpdate,
    db: Session = Depends(get_db),
) -> CourseDayDetailOut:
    day = course_service.update_day(db, day_id, payload)
    course = course_service.get_course_or_404(db, day.course_id, load_tree=True)
    detail = serialize_course_detail(course)
    for d in detail.days:
        if d.id == day.id:
            return d
    raise NotFoundError("Course day not found")


@router.delete(
    "/days/{day_id}",
    response_model=MessageResponse,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
def delete_course_day(day_id: UUID, db: Session = Depends(get_db)) -> MessageResponse:
    day = db.scalar(select(CourseDay).where(CourseDay.id == day_id))
    if day is None:
        raise NotFoundError("Course day not found")
    stored_files = [m.stored_filename for m in day.materials]
    course = course_service.get_course_or_404(db, day.course_id)
    db.delete(day)
    db.flush()
    remaining_days = db.scalars(
        select(CourseDay.day_number).where(CourseDay.course_id == course.id)
    ).all()
    course.total_days = max(remaining_days, default=0)
    db.commit()
    for stored_name in stored_files:
        storage_service.delete_file(stored_name)
    return MessageResponse(message="Course day deleted successfully")
