from __future__ import annotations

import io
import zipfile
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import (
    get_optional_staff,
    get_optional_student,
    require_approved_student,
    require_staff_roles,
)
from app.core.config import get_settings
from app.core.exceptions import AppError, NotFoundError
from app.core.security import utcnow
from app.db.session import get_db
from app.models.auth import StaffUser, User
from app.models.course import Course
from app.models.project import CourseProject, ProjectFile, ProjectSubmission
from app.schemas.project import (
    FacultyProjectOptionOut,
    FacultyProjectsCountsOut,
    FacultyProjectsResponseOut,
    FacultyReviewRequest,
    FacultySubmissionRowOut,
    ProjectAdminOut,
    ProjectCourseOptionOut,
    ProjectCreateRequest,
    ProjectFileOut,
    ProjectUpdateRequest,
    StudentProjectCardOut,
    StudentProjectDetailOut,
    StudentProjectsListOut,
    StudentSubmissionOut,
)
from app.services.parser_service import parse_handout_to_html
from app.services.storage_service import sanitize_filename, storage_service

router = APIRouter(tags=["projects"])

_ALLOWED_BRIEF_EXTS = {".docx", ".pdf"}


def _serialize_file(f: ProjectFile) -> ProjectFileOut:
    prefix = get_settings().api_v1_prefix
    return ProjectFileOut(
        id=f.id,
        project_id=f.project_id,
        original_filename=f.original_filename,
        content_type=f.content_type,
        file_size_bytes=f.file_size_bytes,
        download_url=f"{prefix}/projects/files/{f.id}/download",
    )


def _serialize_admin(p: CourseProject) -> ProjectAdminOut:
    subs = list(p.submissions or [])
    return ProjectAdminOut(
        id=p.id,
        course_id=p.course_id,
        course_title=p.course.title if p.course else "",
        title=p.title,
        description=p.description,
        brief_html=p.brief_html,
        brief_filename=p.brief_filename,
        due_date=p.due_date,
        status=p.status,  # type: ignore[arg-type]
        order_index=p.order_index,
        starter_files=[_serialize_file(f) for f in p.starter_files],
        submitted_count=sum(1 for s in subs if s.status == "submitted"),
        revisions_count=sum(1 for s in subs if s.status == "revisions_required"),
        approved_count=sum(1 for s in subs if s.status == "approved"),
        created_at=p.created_at,
        updated_at=p.updated_at,
    )


def _serialize_student_submission(s: ProjectSubmission) -> StudentSubmissionOut:
    prefix = get_settings().api_v1_prefix
    return StudentSubmissionOut(
        id=s.id,
        project_id=s.project_id,
        submission_filename=s.submission_filename,
        submission_content_type=s.submission_content_type,
        submission_size_bytes=s.submission_size_bytes,
        student_note=s.student_note,
        status=s.status,  # type: ignore[arg-type]
        feedback=s.feedback,
        submitted_at=s.submitted_at,
        reviewed_at=s.reviewed_at,
        download_url=f"{prefix}/student/projects/{s.project_id}/submission/download",
    )


def _get_project_or_404(db: Session, project_id: UUID) -> CourseProject:
    project = db.scalar(
        select(CourseProject)
        .where(CourseProject.id == project_id)
        .options(
            selectinload(CourseProject.course),
            selectinload(CourseProject.starter_files),
            selectinload(CourseProject.submissions),
        )
    )
    if project is None:
        raise NotFoundError("Project not found")
    return project


def _get_published_project_or_404(db: Session, project_id: UUID) -> CourseProject:
    project = db.scalar(
        select(CourseProject)
        .join(Course, Course.id == CourseProject.course_id)
        .where(
            CourseProject.id == project_id,
            CourseProject.status == "published",
            Course.status == "published",
        )
        .options(
            selectinload(CourseProject.course),
            selectinload(CourseProject.starter_files),
        )
    )
    if project is None:
        raise NotFoundError("Project not found")
    return project


def _safe_file_response(stored_path: str, original_filename: str, media_type: str) -> FileResponse:
    path = storage_service.get_file_path(stored_path)
    safe_name = sanitize_filename(original_filename)
    return FileResponse(
        path=path,
        media_type=media_type or "application/octet-stream",
        filename=safe_name,
    )


# ── Content Manager Endpoints ────────────────────────────────────────────────


@router.get(
    "/projects/cm",
    response_model=list[ProjectAdminOut],
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
def cm_list_projects(
    course_id: UUID | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[ProjectAdminOut]:
    stmt = (
        select(CourseProject)
        .options(
            selectinload(CourseProject.course),
            selectinload(CourseProject.starter_files),
            selectinload(CourseProject.submissions),
        )
        .order_by(CourseProject.course_id, CourseProject.order_index, CourseProject.created_at)
    )
    if course_id:
        stmt = stmt.where(CourseProject.course_id == course_id)
    projects = list(db.scalars(stmt).all())
    return [_serialize_admin(p) for p in projects]


@router.post(
    "/projects/cm",
    response_model=ProjectAdminOut,
    status_code=201,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
def cm_create_project(
    payload: ProjectCreateRequest,
    db: Session = Depends(get_db),
) -> ProjectAdminOut:
    course = db.get(Course, payload.course_id)
    if course is None:
        raise NotFoundError("Course not found")

    project = CourseProject(
        course_id=course.id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        brief_html=payload.brief_html.strip(),
        due_date=payload.due_date,
        status=payload.status,
        order_index=payload.order_index,
    )
    db.add(project)
    db.commit()
    return _serialize_admin(_get_project_or_404(db, project.id))


@router.patch(
    "/projects/cm/{project_id}",
    response_model=ProjectAdminOut,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
def cm_update_project(
    project_id: UUID,
    payload: ProjectUpdateRequest,
    db: Session = Depends(get_db),
) -> ProjectAdminOut:
    project = _get_project_or_404(db, project_id)
    if payload.course_id is not None:
        course = db.get(Course, payload.course_id)
        if course is None:
            raise NotFoundError("Course not found")
        project.course_id = course.id
    if payload.title is not None:
        project.title = payload.title.strip()
    if payload.description is not None:
        project.description = payload.description.strip()
    if payload.brief_html is not None:
        project.brief_html = payload.brief_html.strip()
    if payload.clear_due_date:
        project.due_date = None
    elif payload.due_date is not None:
        project.due_date = payload.due_date
    if payload.status is not None:
        project.status = payload.status
    if payload.order_index is not None:
        project.order_index = payload.order_index

    db.commit()
    return _serialize_admin(_get_project_or_404(db, project.id))


@router.delete(
    "/projects/cm/{project_id}",
    status_code=204,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
def cm_delete_project(
    project_id: UUID,
    db: Session = Depends(get_db),
) -> None:
    project = _get_project_or_404(db, project_id)
    stored_to_delete = [f.stored_path for f in project.starter_files] + [
        s.submission_path for s in project.submissions if s.submission_path
    ]
    db.delete(project)
    db.commit()
    for stored in stored_to_delete:
        try:
            storage_service.delete_file(stored)
        except Exception:
            pass


@router.post(
    "/projects/cm/{project_id}/brief",
    response_model=ProjectAdminOut,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
async def cm_upload_brief(
    project_id: UUID,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
) -> ProjectAdminOut:
    project = _get_project_or_404(db, project_id)
    ext = Path(file.filename or "").suffix.lower()
    if ext not in _ALLOWED_BRIEF_EXTS:
        raise AppError(
            "Project brief must be a .docx or .pdf file.",
            status_code=400,
            code="INVALID_BRIEF_TYPE",
        )

    original_name, stored_name, _size, _mime = await storage_service.save_upload(file)
    try:
        path = storage_service.get_file_path(stored_name)
        _title, _sections, html = parse_handout_to_html(path, original_name)
        project.brief_html = html or ""
        project.brief_filename = original_name
        db.commit()
    except AppError:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        raise AppError(
            f"Could not parse brief document: {exc}",
            status_code=400,
            code="BRIEF_PARSE_FAILED",
        ) from exc
    finally:
        try:
            storage_service.delete_file(stored_name)
        except Exception:
            pass

    return _serialize_admin(_get_project_or_404(db, project.id))


def _sanitize_relative_path(raw: str, fallback_name: str) -> str:
    """Keep clean nested subfolder names (e.g. Stores/sales.csv) safely."""
    normalized = (raw or "").replace("\\", "/").strip()
    parts: list[str] = []
    for seg in normalized.split("/"):
        seg = seg.strip()
        if not seg or seg in (".", "..") or ":" in seg:
            continue
        cleaned = sanitize_filename(seg)
        if cleaned:
            parts.append(cleaned)
    if not parts:
        return sanitize_filename(fallback_name)
    joined = "/".join(parts)
    if len(joined) > 240:
        return sanitize_filename(parts[-1])
    return joined


@router.post(
    "/projects/cm/{project_id}/files",
    response_model=ProjectAdminOut,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
async def cm_upload_starter_files(
    project_id: UUID,
    files: list[UploadFile] = File(...),
    relative_paths: list[str] = Form(default=[]),
    db: Session = Depends(get_db),
) -> ProjectAdminOut:
    project = _get_project_or_404(db, project_id)
    if not files:
        raise AppError("Please attach at least one file.", status_code=400, code="NO_FILES")

    saved_paths: list[str] = []
    try:
        for idx, upload in enumerate(files):
            original_name, stored_name, size_bytes, mime_type = await storage_service.save_upload(
                upload
            )
            saved_paths.append(stored_name)
            rel_raw = relative_paths[idx] if idx < len(relative_paths) else ""
            display_name = (
                _sanitize_relative_path(rel_raw, original_name)
                if rel_raw.strip()
                else original_name
            )
            db.add(
                ProjectFile(
                    project_id=project.id,
                    original_filename=display_name,
                    stored_path=stored_name,
                    content_type=mime_type,
                    file_size_bytes=size_bytes,
                )
            )
        db.commit()
    except Exception:
        db.rollback()
        for sp in saved_paths:
            try:
                storage_service.delete_file(sp)
            except Exception:
                pass
        raise

    return _serialize_admin(_get_project_or_404(db, project.id))


@router.delete(
    "/projects/cm/files/{file_id}",
    status_code=204,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
def cm_delete_starter_file(
    file_id: UUID,
    db: Session = Depends(get_db),
) -> None:
    pf = db.get(ProjectFile, file_id)
    if pf is None:
        raise NotFoundError("Starter file not found")
    stored = pf.stored_path
    db.delete(pf)
    db.commit()
    try:
        storage_service.delete_file(stored)
    except Exception:
        pass


# ── Secure Starter File Download (Staff or Approved Student) ─────────────────


@router.delete(
    "/projects/cm/{project_id}/folders",
    status_code=204,
    dependencies=[Depends(require_staff_roles("content_manager"))],
)
def cm_delete_starter_folder(
    project_id: UUID,
    folder: str = Query(..., min_length=1, max_length=180),
    db: Session = Depends(get_db),
) -> None:
    project = _get_project_or_404(db, project_id)
    prefix = _sanitize_relative_path(folder, "").strip("/")
    if not prefix:
        raise AppError("Invalid folder name.", status_code=400, code="INVALID_FOLDER")
    match_prefix = f"{prefix}/"
    targets = [
        pf
        for pf in project.starter_files
        if _sanitize_relative_path(pf.original_filename, pf.original_filename).startswith(
            match_prefix
        )
    ]
    if not targets:
        raise NotFoundError("Folder not found")
    stored_paths = [pf.stored_path for pf in targets]
    for pf in targets:
        db.delete(pf)
    db.commit()
    for sp in stored_paths:
        try:
            storage_service.delete_file(sp)
        except Exception:
            pass


@router.get("/projects/{project_id}/folders/download")
def download_starter_folder(
    project_id: UUID,
    folder: str = Query(..., min_length=1, max_length=180),
    staff: StaffUser | None = Depends(get_optional_staff),
    student: User | None = Depends(get_optional_student),
    db: Session = Depends(get_db),
) -> StreamingResponse:
    project = db.scalar(
        select(CourseProject)
        .where(CourseProject.id == project_id)
        .options(
            selectinload(CourseProject.course),
            selectinload(CourseProject.starter_files),
        )
    )
    if project is None:
        raise NotFoundError("Project not found")

    if staff is None:
        if not (
            student is not None
            and student.profile_completed
            and student.approval_status == "approved"
        ):
            raise AppError(
                "Authentication required to download project files.",
                status_code=401,
                code="UNAUTHORIZED",
            )
        if (
            project.status != "published"
            or project.course is None
            or project.course.status != "published"
        ):
            raise NotFoundError("Project not found")

    prefix = _sanitize_relative_path(folder, "").strip("/")
    if not prefix:
        raise AppError("Invalid folder name.", status_code=400, code="INVALID_FOLDER")
    match_prefix = f"{prefix}/"

    targets = [
        (pf, _sanitize_relative_path(pf.original_filename, pf.original_filename))
        for pf in project.starter_files
    ]
    matched = [(pf, arc) for pf, arc in targets if arc.startswith(match_prefix)]
    if not matched:
        raise NotFoundError("Folder not found")

    buffer = io.BytesIO()
    seen_names: dict[str, int] = {}
    with zipfile.ZipFile(buffer, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
        for pf, arc in matched:
            try:
                file_path = storage_service.get_file_path(pf.stored_path)
            except AppError:
                continue
            final_arc = arc
            if final_arc in seen_names:
                seen_names[final_arc] += 1
                stem = Path(final_arc).stem
                suffix = Path(final_arc).suffix
                parent = str(Path(final_arc).parent).replace("\\", "/")
                dedup_name = f"{stem}_{seen_names[final_arc]}{suffix}"
                final_arc = (
                    f"{parent}/{dedup_name}" if parent not in ("", ".") else dedup_name
                )
            else:
                seen_names[final_arc] = 0
            zf.write(file_path, arcname=final_arc)

    buffer.seek(0)
    zip_name = f"{sanitize_filename(prefix.replace('/', '_'))}.zip"
    return StreamingResponse(
        buffer,
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{zip_name}"'},
    )


@router.get("/projects/{project_id}/files/download-all")
def download_all_starter_files(
    project_id: UUID,
    staff: StaffUser | None = Depends(get_optional_staff),
    student: User | None = Depends(get_optional_student),
    db: Session = Depends(get_db),
) -> StreamingResponse:
    project = db.scalar(
        select(CourseProject)
        .where(CourseProject.id == project_id)
        .options(
            selectinload(CourseProject.course),
            selectinload(CourseProject.starter_files),
        )
    )
    if project is None:
        raise NotFoundError("Project not found")

    if staff is None:
        if not (
            student is not None
            and student.profile_completed
            and student.approval_status == "approved"
        ):
            raise AppError(
                "Authentication required to download project files.",
                status_code=401,
                code="UNAUTHORIZED",
            )
        if (
            project.status != "published"
            or project.course is None
            or project.course.status != "published"
        ):
            raise NotFoundError("Project not found")

    if not project.starter_files:
        raise NotFoundError("No starter files found for this project")

    buffer = io.BytesIO()
    seen_names: dict[str, int] = {}
    with zipfile.ZipFile(buffer, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
        for pf in project.starter_files:
            try:
                file_path = storage_service.get_file_path(pf.stored_path)
            except AppError:
                continue
            arc = _sanitize_relative_path(pf.original_filename, pf.original_filename)
            if arc in seen_names:
                seen_names[arc] += 1
                stem = Path(arc).stem
                suffix = Path(arc).suffix
                parent = str(Path(arc).parent).replace("\\", "/")
                dedup_name = f"{stem}_{seen_names[arc]}{suffix}"
                arc = f"{parent}/{dedup_name}" if parent not in ("", ".") else dedup_name
            else:
                seen_names[arc] = 0
            zf.write(file_path, arcname=arc)

    buffer.seek(0)
    zip_name = f"{sanitize_filename(project.title)}_files.zip"
    return StreamingResponse(
        buffer,
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{zip_name}"'},
    )


@router.get("/projects/files/{file_id}/download")
def download_starter_file(
    file_id: UUID,
    staff: StaffUser | None = Depends(get_optional_staff),
    student: User | None = Depends(get_optional_student),
    db: Session = Depends(get_db),
) -> FileResponse:
    pf = db.scalar(
        select(ProjectFile)
        .where(ProjectFile.id == file_id)
        .options(selectinload(ProjectFile.project).selectinload(CourseProject.course))
    )
    if pf is None or pf.project is None:
        raise NotFoundError("File not found")

    if staff is not None:
        return _safe_file_response(pf.stored_path, pf.original_filename, pf.content_type)

    if student is not None and student.profile_completed and student.approval_status == "approved":
        if (
            pf.project.status == "published"
            and pf.project.course is not None
            and pf.project.course.status == "published"
        ):
            return _safe_file_response(pf.stored_path, pf.original_filename, pf.content_type)
        raise NotFoundError("File not found")

    raise AppError("Authentication required to download this file.", status_code=401, code="UNAUTHORIZED")


# ── Student Endpoints ────────────────────────────────────────────────────────


@router.get("/student/projects", response_model=StudentProjectsListOut)
def student_list_projects(
    course_id: UUID | None = Query(default=None),
    student: User = Depends(require_approved_student),
    db: Session = Depends(get_db),
) -> StudentProjectsListOut:
    all_projects = list(
        db.scalars(
            select(CourseProject)
            .join(Course, Course.id == CourseProject.course_id)
            .where(CourseProject.status == "published", Course.status == "published")
            .options(
                selectinload(CourseProject.course),
                selectinload(CourseProject.starter_files),
            )
            .order_by(CourseProject.course_id, CourseProject.order_index, CourseProject.created_at)
        ).all()
    )

    course_map: dict[UUID, ProjectCourseOptionOut] = {}
    for p in all_projects:
        if p.course_id not in course_map:
            course_map[p.course_id] = ProjectCourseOptionOut(
                id=p.course_id,
                slug=p.course.slug,
                title=p.course.title,
                category=p.course.category or "",
                project_count=0,
            )
        course_map[p.course_id].project_count += 1

    filtered = [p for p in all_projects if course_id is None or p.course_id == course_id]
    sub_map: dict[UUID, ProjectSubmission] = {}
    if filtered:
        subs = list(
            db.scalars(
                select(ProjectSubmission).where(
                    ProjectSubmission.user_id == student.id,
                    ProjectSubmission.project_id.in_([p.id for p in filtered]),
                )
            ).all()
        )
        sub_map = {s.project_id: s for s in subs}

    cards: list[StudentProjectCardOut] = []
    for p in filtered:
        sub = sub_map.get(p.id)
        cards.append(
            StudentProjectCardOut(
                id=p.id,
                course_id=p.course_id,
                course_slug=p.course.slug,
                course_title=p.course.title,
                course_category=p.course.category or "",
                title=p.title,
                description=p.description,
                brief_filename=p.brief_filename,
                due_date=p.due_date,
                order_index=p.order_index,
                files_count=len(p.starter_files),
                submission_status=sub.status if sub else "not_started",  # type: ignore[arg-type]
                has_feedback=bool(sub and sub.feedback.strip()),
            )
        )

    courses_sorted = sorted(course_map.values(), key=lambda c: c.title.lower())
    return StudentProjectsListOut(courses=courses_sorted, projects=cards)


@router.get("/student/projects/{project_id}", response_model=StudentProjectDetailOut)
def student_get_project(
    project_id: UUID,
    student: User = Depends(require_approved_student),
    db: Session = Depends(get_db),
) -> StudentProjectDetailOut:
    project = _get_published_project_or_404(db, project_id)
    sub = db.scalar(
        select(ProjectSubmission).where(
            ProjectSubmission.project_id == project.id,
            ProjectSubmission.user_id == student.id,
        )
    )
    return StudentProjectDetailOut(
        id=project.id,
        course_id=project.course_id,
        course_slug=project.course.slug,
        course_title=project.course.title,
        course_category=project.course.category or "",
        title=project.title,
        description=project.description,
        brief_html=project.brief_html,
        brief_filename=project.brief_filename,
        due_date=project.due_date,
        order_index=project.order_index,
        starter_files=[_serialize_file(f) for f in project.starter_files],
        submission=_serialize_student_submission(sub) if sub else None,
    )


@router.post("/student/projects/{project_id}/submit", response_model=StudentProjectDetailOut)
async def student_submit_project(
    project_id: UUID,
    file: UploadFile = File(...),
    note: str = Form(default=""),
    student: User = Depends(require_approved_student),
    db: Session = Depends(get_db),
) -> StudentProjectDetailOut:
    project = _get_published_project_or_404(db, project_id)
    existing = db.scalar(
        select(ProjectSubmission).where(
            ProjectSubmission.project_id == project.id,
            ProjectSubmission.user_id == student.id,
        )
    )
    if existing and existing.status == "approved":
        raise AppError(
            "This project has already been approved and cannot be re-submitted.",
            status_code=409,
            code="PROJECT_ALREADY_APPROVED",
        )

    original_name, stored_name, size_bytes, mime_type = await storage_service.save_upload(file)
    old_path: str | None = None
    try:
        clean_note = note.strip()[:2000]
        if existing:
            old_path = existing.submission_path
            existing.submission_filename = original_name
            existing.submission_path = stored_name
            existing.submission_content_type = mime_type
            existing.submission_size_bytes = size_bytes
            existing.student_note = clean_note
            existing.status = "submitted"
            existing.submitted_at = utcnow()
        else:
            db.add(
                ProjectSubmission(
                    project_id=project.id,
                    user_id=student.id,
                    submission_filename=original_name,
                    submission_path=stored_name,
                    submission_content_type=mime_type,
                    submission_size_bytes=size_bytes,
                    student_note=clean_note,
                    status="submitted",
                    submitted_at=utcnow(),
                )
            )
        db.commit()
    except Exception:
        db.rollback()
        try:
            storage_service.delete_file(stored_name)
        except Exception:
            pass
        raise

    if old_path and old_path != stored_name:
        try:
            storage_service.delete_file(old_path)
        except Exception:
            pass

    return student_get_project(project_id=project.id, student=student, db=db)


@router.get("/student/projects/{project_id}/submission/download")
def student_download_own_submission(
    project_id: UUID,
    student: User = Depends(require_approved_student),
    db: Session = Depends(get_db),
) -> FileResponse:
    sub = db.scalar(
        select(ProjectSubmission).where(
            ProjectSubmission.project_id == project_id,
            ProjectSubmission.user_id == student.id,
        )
    )
    if sub is None:
        raise NotFoundError("Submission not found")
    return _safe_file_response(
        sub.submission_path, sub.submission_filename, sub.submission_content_type
    )


# ── Faculty Endpoints ────────────────────────────────────────────────────────


@router.get(
    "/faculty/projects",
    response_model=FacultyProjectsResponseOut,
    dependencies=[Depends(require_staff_roles("faculty"))],
)
def faculty_list_submissions(
    course_id: UUID | None = Query(default=None),
    project_id: UUID | None = Query(default=None),
    status: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> FacultyProjectsResponseOut:
    prefix = get_settings().api_v1_prefix
    all_projects = list(
        db.scalars(
            select(CourseProject)
            .options(selectinload(CourseProject.course))
            .order_by(CourseProject.course_id, CourseProject.order_index)
        ).all()
    )

    course_map: dict[UUID, ProjectCourseOptionOut] = {}
    project_opts: list[FacultyProjectOptionOut] = []
    for p in all_projects:
        if p.course_id not in course_map and p.course:
            course_map[p.course_id] = ProjectCourseOptionOut(
                id=p.course_id,
                slug=p.course.slug,
                title=p.course.title,
                category=p.course.category or "",
                project_count=0,
            )
        if p.course_id in course_map:
            course_map[p.course_id].project_count += 1
        if course_id is None or p.course_id == course_id:
            project_opts.append(
                FacultyProjectOptionOut(id=p.id, course_id=p.course_id, title=p.title)
            )

    stmt = (
        select(ProjectSubmission)
        .join(CourseProject, CourseProject.id == ProjectSubmission.project_id)
        .options(
            selectinload(ProjectSubmission.project).selectinload(CourseProject.course),
            selectinload(ProjectSubmission.student),
            selectinload(ProjectSubmission.reviewed_by),
        )
        .order_by(ProjectSubmission.submitted_at.desc())
    )
    if course_id:
        stmt = stmt.where(CourseProject.course_id == course_id)
    if project_id:
        stmt = stmt.where(ProjectSubmission.project_id == project_id)

    all_matching = list(db.scalars(stmt).all())
    counts = FacultyProjectsCountsOut(
        total=len(all_matching),
        submitted=sum(1 for s in all_matching if s.status == "submitted"),
        revisions_required=sum(1 for s in all_matching if s.status == "revisions_required"),
        approved=sum(1 for s in all_matching if s.status == "approved"),
    )

    if status and status in ("submitted", "revisions_required", "approved"):
        rows = [s for s in all_matching if s.status == status]
    else:
        rows = all_matching

    out_rows = [
        FacultySubmissionRowOut(
            id=s.id,
            project_id=s.project_id,
            project_title=s.project.title if s.project else "",
            course_id=s.project.course_id if s.project else s.project_id,
            course_title=(
                s.project.course.title if s.project and s.project.course else ""
            ),
            user_id=s.user_id,
            student_name=s.student.full_name if s.student else "Student",
            student_email=s.student.email if s.student else "",
            student_avatar_url=s.student.avatar_url if s.student else None,
            submission_filename=s.submission_filename,
            submission_size_bytes=s.submission_size_bytes,
            student_note=s.student_note,
            status=s.status,  # type: ignore[arg-type]
            feedback=s.feedback,
            submitted_at=s.submitted_at,
            reviewed_at=s.reviewed_at,
            reviewed_by_name=s.reviewed_by.full_name if s.reviewed_by else None,
            download_url=f"{prefix}/faculty/projects/submissions/{s.id}/download",
        )
        for s in rows
    ]

    return FacultyProjectsResponseOut(
        courses=sorted(course_map.values(), key=lambda c: c.title.lower()),
        projects=project_opts,
        counts=counts,
        submissions=out_rows,
    )


@router.post(
    "/faculty/projects/submissions/{submission_id}/review",
    response_model=FacultySubmissionRowOut,
)
def faculty_review_submission(
    submission_id: UUID,
    payload: FacultyReviewRequest,
    staff: StaffUser = Depends(require_staff_roles("faculty")),
    db: Session = Depends(get_db),
) -> FacultySubmissionRowOut:
    sub = db.scalar(
        select(ProjectSubmission)
        .where(ProjectSubmission.id == submission_id)
        .options(
            selectinload(ProjectSubmission.project).selectinload(CourseProject.course),
            selectinload(ProjectSubmission.student),
            selectinload(ProjectSubmission.reviewed_by),
        )
    )
    if sub is None:
        raise NotFoundError("Submission not found")

    feedback = payload.feedback.strip()
    if payload.status == "revisions_required" and not feedback:
        raise AppError(
            "Please add brief feedback explaining what needs revision.",
            status_code=400,
            code="FEEDBACK_REQUIRED",
        )

    sub.status = payload.status
    sub.feedback = feedback
    sub.reviewed_by_id = staff.id
    sub.reviewed_at = utcnow()
    db.commit()

    prefix = get_settings().api_v1_prefix
    return FacultySubmissionRowOut(
        id=sub.id,
        project_id=sub.project_id,
        project_title=sub.project.title if sub.project else "",
        course_id=sub.project.course_id if sub.project else sub.project_id,
        course_title=sub.project.course.title if sub.project and sub.project.course else "",
        user_id=sub.user_id,
        student_name=sub.student.full_name if sub.student else "Student",
        student_email=sub.student.email if sub.student else "",
        student_avatar_url=sub.student.avatar_url if sub.student else None,
        submission_filename=sub.submission_filename,
        submission_size_bytes=sub.submission_size_bytes,
        student_note=sub.student_note,
        status=sub.status,  # type: ignore[arg-type]
        feedback=sub.feedback,
        submitted_at=sub.submitted_at,
        reviewed_at=sub.reviewed_at,
        reviewed_by_name=staff.full_name,
        download_url=f"{prefix}/faculty/projects/submissions/{sub.id}/download",
    )


@router.get(
    "/faculty/projects/submissions/{submission_id}/download",
    dependencies=[Depends(require_staff_roles("faculty"))],
)
def faculty_download_submission(
    submission_id: UUID,
    db: Session = Depends(get_db),
) -> FileResponse:
    sub = db.get(ProjectSubmission, submission_id)
    if sub is None:
        raise NotFoundError("Submission not found")
    return _safe_file_response(
        sub.submission_path, sub.submission_filename, sub.submission_content_type
    )
