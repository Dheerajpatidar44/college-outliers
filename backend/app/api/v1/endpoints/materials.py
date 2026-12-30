from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_optional_staff, get_optional_student, require_staff_roles
from app.core.exceptions import AppError, NotFoundError
from app.db.session import get_db
from app.models.auth import StaffUser, User
from app.models.content import Lesson, Quiz, QuizQuestion
from app.models.course import Course, CourseDay
from app.models.material import CourseMaterial
from app.schemas.common import MessageResponse
from app.schemas.course import CourseDayDetailOut
from app.schemas.material import (
    BulkUploadItemResult,
    BulkUploadResponse,
    MaterialOut,
    MaterialSlot,
)
from app.services import course_service
from app.services.filename_matcher import detect_day_and_slot
from app.services.material_service import (
    parse_material_into_day,
    serialize_material,
    serialize_quiz,
)
from app.services.parser_service import parse_handout_to_html, parse_quiz_document
from app.services.storage_service import sanitize_filename, storage_service
from app.schemas.content import LessonOut

router = APIRouter(tags=["materials"])


@router.post(
    "/courses/{course_id}/days/{day_id}/upload-fast",
    response_model=CourseDayDetailOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
async def upload_to_day_single_tx(
    course_id: UUID,
    day_id: UUID,
    file: UploadFile = File(...),
    slot: MaterialSlot = Form(...),
    mode: str = Form(default="append"),
    target_item_id: UUID | None = Form(default=None),
    auto_publish: bool = Form(default=True),
    db: Session = Depends(get_db),
) -> CourseDayDetailOut:
    """Fast single-transaction upload: parses file locally BEFORE committing once to Neon, returns updated Day."""
    original_name, stored_name, file_size, mime_type = await storage_service.save_upload(file)
    file_path = storage_service.get_file_path(stored_name)

    # 1. Parse locally on CPU before touching Neon DB (cuts cloud round-trips dramatically)
    parsed_handout: tuple[str, list, str] | None = None
    parsed_quiz: tuple[str, list] | None = None
    parse_status = "not_applicable" if slot == "practice" else "uploaded"
    parse_error: str | None = None

    ext = file_path.suffix.lower()
    if slot in {"handout", "quiz"} and ext in {".pdf", ".docx"}:
        try:
            if slot == "handout":
                parsed_handout = parse_handout_to_html(file_path, fallback_title=file_path.stem)
                parse_status = "parsed"
            else:
                parsed_quiz = parse_quiz_document(file_path, fallback_title="Quiz")
                parse_status = "parsed" if parsed_quiz[1] else "failed"
                if not parsed_quiz[1]:
                    parse_error = "No numbered MCQ questions detected."
        except Exception as exc:
            parse_status = "failed"
            parse_error = str(exc)

    # 2. Single DB query + single commit
    day = db.scalar(
        select(CourseDay)
        .where(CourseDay.id == day_id, CourseDay.course_id == course_id)
        .options(
            selectinload(CourseDay.lessons),
            selectinload(CourseDay.quizzes).selectinload(Quiz.questions),
            selectinload(CourseDay.materials),
        )
    )
    if day is None:
        storage_service.delete_file(stored_name)
        raise NotFoundError("Course day not found")

    course = db.scalar(select(Course).where(Course.id == course_id))
    if course is None:
        storage_service.delete_file(stored_name)
        raise NotFoundError("Course not found")

    material = CourseMaterial(
        course_id=course_id,
        course_day_id=day.id,
        slot=slot,
        original_filename=original_name,
        stored_filename=stored_name,
        mime_type=mime_type,
        file_size_bytes=file_size,
        parse_status=parse_status,
        parse_error=parse_error,
    )
    db.add(material)
    db.flush()

    if parsed_handout is not None:
        title, sections, content_html = parsed_handout
        existing_lesson = None
        if mode == "replace":
            if target_item_id:
                existing_lesson = next((l for l in day.lessons if l.id == target_item_id), None)
            elif day.lessons:
                existing_lesson = sorted(day.lessons, key=lambda l: l.order_index)[0]

        if existing_lesson:
            existing_lesson.source_material_id = material.id
            existing_lesson.title = title
            existing_lesson.sections_json = sections
            existing_lesson.content_html = content_html
        else:
            next_order = max((l.order_index for l in day.lessons), default=0) + 1
            new_lesson = Lesson(
                course_day_id=day.id,
                source_material_id=material.id,
                order_index=next_order,
                title=title,
                points=20,
                sections_json=sections,
                content_html=content_html,
            )
            db.add(new_lesson)
            day.lessons.append(new_lesson)

        if day.title.strip().lower() == f"day {day.day_number}":
            day.title = title

    if parsed_quiz is not None and parsed_quiz[1]:
        q_title, questions_data = parsed_quiz
        existing_quiz = None
        if mode == "replace":
            if target_item_id:
                existing_quiz = next((q for q in day.quizzes if q.id == target_item_id), None)
            elif day.quizzes:
                existing_quiz = day.quizzes[0]

        if existing_quiz:
            quiz = existing_quiz
            quiz.source_material_id = material.id
            quiz.title = q_title
            quiz.status = "needs_review"
            quiz.questions.clear()
            db.flush()
        else:
            quiz = Quiz(
                course_day_id=day.id,
                source_material_id=material.id,
                title=q_title,
                points=50,
                status="needs_review",
            )
            db.add(quiz)
            db.flush()
            day.quizzes.append(quiz)

        for q_data in questions_data:
            quiz.questions.append(
                QuizQuestion(
                    order_index=q_data["order_index"],
                    question_text=q_data["question_text"],
                    options_json=q_data["options_json"],
                    correct_index=None,
                    explanation="",
                )
            )

    if auto_publish:
        day.status = "published"
        if course.status != "published":
            course.status = "published"

    db.commit()
    db.expire_all()

    # Reload only this single Day with relationships
    refreshed = db.scalar(
        select(CourseDay)
        .where(CourseDay.id == day.id)
        .options(
            selectinload(CourseDay.lessons),
            selectinload(CourseDay.quizzes).selectinload(Quiz.questions),
            selectinload(CourseDay.materials),
        )
    )
    assert refreshed is not None
    return CourseDayDetailOut(
        id=refreshed.id,
        course_id=refreshed.course_id,
        day_number=refreshed.day_number,
        title=refreshed.title,
        status=refreshed.status,  # type: ignore[arg-type]
        lessons=[
            LessonOut.model_validate(l)
            for l in sorted(refreshed.lessons, key=lambda x: x.order_index)
        ],
        quizzes=[serialize_quiz(q) for q in refreshed.quizzes],
        materials=[serialize_material(m) for m in refreshed.materials],
        created_at=refreshed.created_at,
        updated_at=refreshed.updated_at,
    )


@router.get(
    "/courses/{course_id}/materials",
    response_model=list[MaterialOut],
    dependencies=[Depends(require_staff_roles("content_manager", "program_manager"))],
)
def list_course_materials(course_id: UUID, db: Session = Depends(get_db)) -> list[MaterialOut]:
    course_service.get_course_or_404(db, course_id)
    stmt = (
        select(CourseMaterial)
        .where(CourseMaterial.course_id == course_id)
        .order_by(CourseMaterial.created_at.desc())
    )
    return [serialize_material(m) for m in db.scalars(stmt).all()]


@router.post(
    "/courses/{course_id}/materials/upload",
    response_model=MaterialOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
async def upload_single_material(
    course_id: UUID,
    file: UploadFile = File(...),
    slot: MaterialSlot = Form(...),
    day_id: UUID | None = Form(default=None),
    day_number: int | None = Form(default=None),
    auto_parse: bool = Form(default=True),
    db: Session = Depends(get_db),
) -> MaterialOut:
    course_service.get_course_or_404(db, course_id)

    resolved_day_id = day_id
    if resolved_day_id is None and day_number is not None:
        day = course_service.get_or_create_day(db, course_id, day_number)
        resolved_day_id = day.id

    original_name, stored_name, file_size, mime_type = await storage_service.save_upload(file)
    material = CourseMaterial(
        course_id=course_id,
        course_day_id=resolved_day_id,
        slot=slot,
        original_filename=original_name,
        stored_filename=stored_name,
        mime_type=mime_type,
        file_size_bytes=file_size,
        parse_status="not_applicable" if slot == "practice" else "uploaded",
    )
    db.add(material)
    db.commit()
    db.refresh(material)

    if auto_parse and slot in {"handout", "quiz"} and resolved_day_id is not None:
        material = parse_material_into_day(db, material)

    return serialize_material(material)


@router.post(
    "/courses/{course_id}/materials/bulk-upload",
    response_model=BulkUploadResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
async def bulk_upload_materials(
    course_id: UUID,
    files: list[UploadFile] = File(...),
    auto_parse: bool = Form(default=True),
    auto_publish: bool = Form(default=True),
    db: Session = Depends(get_db),
) -> BulkUploadResponse:
    course = course_service.get_course_or_404(db, course_id)

    results: list[BulkUploadItemResult] = []
    succeeded = 0
    skipped = 0
    failed = 0

    for upload in files:
        filename = upload.filename or "unknown"
        day_number, slot = detect_day_and_slot(filename)
        if slot is None:
            skipped += 1
            results.append(
                BulkUploadItemResult(
                    filename=filename,
                    detected_day_number=day_number,
                    detected_slot=None,
                    status="skipped",
                    message="Could not determine slot (handout, quiz, or practice)",
                )
            )
            await upload.close()
            continue

        try:
            day_id = None
            if day_number is not None:
                day = course_service.get_or_create_day(db, course_id, day_number)
                if auto_publish:
                    day.status = "published"
                day_id = day.id

            if auto_publish and course.status != "published":
                course.status = "published"

            original_name, stored_name, file_size, mime_type = await storage_service.save_upload(upload)
            material = CourseMaterial(
                course_id=course_id,
                course_day_id=day_id,
                slot=slot,
                original_filename=original_name,
                stored_filename=stored_name,
                mime_type=mime_type,
                file_size_bytes=file_size,
                parse_status="not_applicable" if slot == "practice" else "uploaded",
            )
            db.add(material)
            db.commit()
            db.refresh(material)

            if auto_parse and slot in {"handout", "quiz"} and day_id is not None:
                material = parse_material_into_day(db, material)

            succeeded += 1
            msg = (
                f"Uploaded to Day {day_number} ({slot})"
                if day_number is not None
                else f"Uploaded as unassigned ({slot})"
            )
            if material.parse_status == "parsed":
                msg += " & parsed"
            results.append(
                BulkUploadItemResult(
                    filename=original_name,
                    detected_day_number=day_number,
                    detected_slot=slot,
                    status="success",
                    message=msg,
                    material=serialize_material(material),
                )
            )
        except AppError as exc:
            failed += 1
            results.append(
                BulkUploadItemResult(
                    filename=filename,
                    detected_day_number=day_number,
                    detected_slot=slot,
                    status="failed",
                    message=exc.message,
                )
            )
        except Exception as exc:
            failed += 1
            results.append(
                BulkUploadItemResult(
                    filename=filename,
                    detected_day_number=day_number,
                    detected_slot=slot,
                    status="failed",
                    message=str(exc),
                )
            )

    return BulkUploadResponse(
        total_files=len(files),
        succeeded=succeeded,
        skipped=skipped,
        failed=failed,
        items=results,
    )


@router.post(
    "/materials/{material_id}/parse",
    response_model=MaterialOut,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
def reparse_material(material_id: UUID, db: Session = Depends(get_db)) -> MaterialOut:
    material = db.scalar(select(CourseMaterial).where(CourseMaterial.id == material_id))
    if material is None:
        raise NotFoundError("Material not found")
    updated = parse_material_into_day(db, material)
    return serialize_material(updated)


@router.get("/materials/{material_id}/download")
def download_material(
    material_id: UUID,
    db: Session = Depends(get_db),
    staff: StaffUser | None = Depends(get_optional_staff),
    student: User | None = Depends(get_optional_student),
) -> FileResponse:
    material = db.scalar(select(CourseMaterial).where(CourseMaterial.id == material_id))
    if material is None:
        raise NotFoundError("Material not found")

    # Staff can download any material; students may ONLY download practice files once approved
    if staff is None:
        if student is None:
            raise AppError("Please sign in to download this file.", status_code=401, code="UNAUTHORIZED")
        if not student.profile_completed or student.approval_status != "approved":
            raise AppError("Your account is not approved to download files yet.", status_code=403, code="FORBIDDEN")
        if material.slot != "practice":
            raise AppError("Only practice files are downloadable by students.", status_code=403, code="DOWNLOAD_NOT_ALLOWED")

    file_path = storage_service.get_file_path(material.stored_filename)
    return FileResponse(
        path=file_path,
        media_type=material.mime_type,
        filename=sanitize_filename(material.original_filename),
    )


@router.delete(
    "/materials/{material_id}",
    response_model=MessageResponse,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
def delete_material(material_id: UUID, db: Session = Depends(get_db)) -> MessageResponse:
    material = db.scalar(select(CourseMaterial).where(CourseMaterial.id == material_id))
    if material is None:
        raise NotFoundError("Material not found")
    stored = material.stored_filename
    db.delete(material)
    db.commit()
    storage_service.delete_file(stored)
    return MessageResponse(message="Material deleted successfully")
