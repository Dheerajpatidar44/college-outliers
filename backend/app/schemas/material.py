from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

MaterialSlot = Literal["handout", "quiz", "practice"]
ParseStatus = Literal["uploaded", "parsed", "not_applicable", "failed"]


class MaterialOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    course_id: UUID
    course_day_id: UUID | None
    slot: MaterialSlot
    original_filename: str
    mime_type: str
    file_size_bytes: int
    parse_status: ParseStatus
    parse_error: str | None
    download_url: str
    created_at: datetime


class BulkUploadItemResult(BaseModel):
    filename: str
    detected_day_number: int | None
    detected_slot: MaterialSlot | None
    status: Literal["success", "skipped", "failed"]
    message: str
    material: MaterialOut | None = None


class BulkUploadResponse(BaseModel):
    total_files: int
    succeeded: int
    skipped: int
    failed: int
    items: list[BulkUploadItemResult]

