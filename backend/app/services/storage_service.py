import mimetypes
import re
import uuid
from pathlib import Path

from fastapi import UploadFile

from app.core.config import get_settings
from app.core.exceptions import AppError

ALLOWED_EXTENSIONS = {
    ".pdf",
    ".docx",
    ".doc",
    ".xlsx",
    ".xlsm",
    ".xls",
    ".csv",
    ".pptx",
    ".ppt",
    ".zip",
    ".txt",
    ".json",
    ".sql",
    ".py",
    ".ipynb",
    ".bas",
}


def sanitize_filename(name: str) -> str:
    base = Path(name or "file").name
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", base).strip("._")
    return cleaned or "file"


def get_extension(filename: str) -> str:
    return Path(filename).suffix.lower()


def resolve_mime_type(filename: str, fallback: str | None = None) -> str:
    guessed, _ = mimetypes.guess_type(filename)
    if guessed:
        return guessed
    return fallback or "application/octet-stream"


class StorageService:
    """Local disk storage adapter; swap implementation for Cloudinary/S3 later."""

    def __init__(self) -> None:
        self.settings = get_settings()

    def validate_extension(self, filename: str) -> str:
        ext = get_extension(filename)
        if ext not in ALLOWED_EXTENSIONS:
            allowed = ", ".join(sorted(ALLOWED_EXTENSIONS))
            raise AppError(
                f"Unsupported file type '{ext or 'unknown'}'. Allowed: {allowed}",
                status_code=400,
                code="INVALID_FILE_TYPE",
            )
        return ext

    async def save_upload(self, upload: UploadFile) -> tuple[str, str, int, str]:
        original_name = Path(upload.filename or "document").name
        ext = self.validate_extension(original_name)
        stored_name = f"{uuid.uuid4().hex}{ext}"
        destination = self._safe_resolve(stored_name)

        max_bytes = self.settings.max_upload_bytes
        total_bytes = 0

        try:
            with destination.open("wb") as buffer:
                while True:
                    chunk = await upload.read(1024 * 1024)
                    if not chunk:
                        break
                    total_bytes += len(chunk)
                    if total_bytes > max_bytes:
                        buffer.close()
                        destination.unlink(missing_ok=True)
                        raise AppError(
                            f"File exceeds maximum size of {self.settings.max_upload_mb} MB",
                            status_code=413,
                            code="FILE_TOO_LARGE",
                        )
                    buffer.write(chunk)
        finally:
            await upload.close()

        if total_bytes == 0:
            destination.unlink(missing_ok=True)
            raise AppError("Uploaded file is empty", status_code=400, code="EMPTY_FILE")

        mime_type = resolve_mime_type(original_name, upload.content_type)
        return original_name, stored_name, total_bytes, mime_type

    def get_file_path(self, stored_filename: str) -> Path:
        path = self._safe_resolve(stored_filename)
        if not path.is_file():
            raise AppError("Stored file not found on server", status_code=404, code="FILE_MISSING")
        return path

    def delete_file(self, stored_filename: str) -> None:
        path = self._safe_resolve(stored_filename)
        path.unlink(missing_ok=True)

    def _safe_resolve(self, stored_filename: str) -> Path:
        root = self.settings.upload_path.resolve()
        candidate = (root / Path(stored_filename).name).resolve()
        if candidate.parent != root:
            raise AppError("Invalid file path", status_code=400, code="INVALID_PATH")
        return candidate


storage_service = StorageService()
