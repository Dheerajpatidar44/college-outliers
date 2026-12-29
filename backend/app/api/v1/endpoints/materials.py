from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import AppError, NotFoundError
from app.db.session import get_db
from app.models.material import CourseMaterial
from app.schemas.common import MessageResponse
from app.schemas.material import (
    BulkUploadItemResult,
    BulkUploadResponse,
    MaterialOut,
    MaterialSlot,
)
from app.services import course_service
from app.services.filename_matcher import detect_day_and_slot
from app.services.material_service import parse_material_into_day, serialize_material
from app.services.storage_service import sanitize_filename, storage_service

router = APIRouter(tags=["materials"])


@router.get("/courses/{course_id}/materials", response_model=list[MaterialOut])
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
)
async def bulk_upload_materials(
    course_id: UUID,
    files: list[UploadFile] = File(...),
    auto_parse: bool = Form(default=True),
    db: Session = Depends(get_db),
) -> BulkUploadResponse:
    course_service.get_course_or_404(db, course_id)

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
                day_id = day.id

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


@router.post("/materials/{material_id}/parse", response_model=MaterialOut)
def reparse_material(material_id: UUID, db: Session = Depends(get_db)) -> MaterialOut:
    material = db.scalar(select(CourseMaterial).where(CourseMaterial.id == material_id))
    if material is None:
        raise NotFoundError("Material not found")
    updated = parse_material_into_day(db, material)
    return serialize_material(updated)


@router.get("/materials/{material_id}/download")
def download_material(material_id: UUID, db: Session = Depends(get_db)) -> FileResponse:
    material = db.scalar(select(CourseMaterial).where(CourseMaterial.id == material_id))
    if material is None:
        raise NotFoundError("Material not found")
    file_path = storage_service.get_file_path(material.stored_filename)
    return FileResponse(
        path=file_path,
        media_type=material.mime_type,
        filename=sanitize_filename(material.original_filename),
    )


@router.delete("/materials/{material_id}", response_model=MessageResponse)
def delete_material(material_id: UUID, db: Session = Depends(get_db)) -> MessageResponse:
    material = db.scalar(select(CourseMaterial).where(CourseMaterial.id == material_id))
    if material is None:
        raise NotFoundError("Material not found")
    stored = material.stored_filename
    db.delete(material)
    db.commit()
    storage_service.delete_file(stored)
    return MessageResponse(message="Material deleted successfully")
