"""File storage for file_upload answers and theme background images.

Files live on disk under UPLOAD_DIR with a random name (never the user's filename, so no path
tricks); the original name is kept in the `uploads` row for display and download.
"""
from __future__ import annotations

import os
from pathlib import Path
from typing import Optional

from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from ..db import UPLOAD_DIR
from ..models import Form, Question, Upload, new_id
from .question_types import DEFAULT_MAX_FILE_MB

CHUNK = 1024 * 1024
BACKGROUND_MAX_MB = 5
BACKGROUND_EXTENSIONS = {"png", "jpg", "jpeg", "webp", "gif"}


def _clean_name(name: Optional[str]) -> str:
    base = os.path.basename((name or "file").replace("\\", "/")).strip() or "file"
    return base[:200]


def _extension(name: str) -> str:
    return Path(name).suffix.lower().lstrip(".")


def _store(file: UploadFile, max_bytes: int) -> tuple[str, int]:
    """Stream to disk, aborting (and cleaning up) as soon as the size limit is exceeded."""
    stored = new_id()
    path = UPLOAD_DIR / stored
    size = 0
    try:
        with open(path, "wb") as out:
            while chunk := file.file.read(CHUNK):
                size += len(chunk)
                if size > max_bytes:
                    raise HTTPException(
                        status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        f"File is too large (limit {max_bytes / (1024 * 1024):g} MB)",
                    )
                out.write(chunk)
    except Exception:
        path.unlink(missing_ok=True)
        raise
    if size == 0:
        path.unlink(missing_ok=True)
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The file is empty")
    return stored, size


def save_answer_file(db: Session, form: Form, question_id: str, file: UploadFile) -> Upload:
    """Store a respondent's file for a file_upload question, enforcing that question's limits."""
    question: Optional[Question] = next((q for q in form.questions if q.id == question_id), None)
    if question is None or question.type != "file_upload":
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "This question does not accept files")

    props = question.properties or {}
    name = _clean_name(file.filename)
    allowed = props.get("allowed_extensions") or []
    if allowed and _extension(name) not in allowed:
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            f"Only these file types are allowed: {', '.join(allowed)}",
        )

    max_bytes = int(float(props.get("max_size_mb", DEFAULT_MAX_FILE_MB)) * 1024 * 1024)
    stored, size = _store(file, max_bytes)
    upload = Upload(
        form_id=form.id,
        question_id=question.id,
        original_name=name,
        stored_name=stored,
        mime=(file.content_type or "application/octet-stream")[:120],
        size=size,
    )
    db.add(upload)
    db.commit()
    db.refresh(upload)
    return upload


def save_background_image(db: Session, form: Form, file: UploadFile) -> Upload:
    """Store a theme background image for a form (images only)."""
    name = _clean_name(file.filename)
    if _extension(name) not in BACKGROUND_EXTENSIONS or not (file.content_type or "").startswith("image/"):
        raise HTTPException(status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, "Please upload a PNG, JPG, WEBP or GIF image")
    stored, size = _store(file, BACKGROUND_MAX_MB * 1024 * 1024)
    upload = Upload(
        form_id=form.id,
        question_id=None,
        original_name=name,
        stored_name=stored,
        mime=file.content_type[:120],
        size=size,
    )
    db.add(upload)
    db.commit()
    db.refresh(upload)
    return upload


def file_path(upload: Upload) -> Path:
    return UPLOAD_DIR / upload.stored_name


def delete_files(uploads: list[Upload]) -> None:
    """Remove files from disk (rows are removed by the caller / cascades)."""
    for upload in uploads:
        file_path(upload).unlink(missing_ok=True)


def to_out(upload: Upload) -> dict:
    return {
        "id": upload.id,
        "name": upload.original_name,
        "size": upload.size,
        "mime": upload.mime,
        "url": f"/api/uploads/{upload.id}",
    }
