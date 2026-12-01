"""Creator-side reads of a form's responses (list, detail, delete)."""
from __future__ import annotations

from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from ..models import Form, Response, Upload
from . import upload_service


def response_to_dict(response: Response) -> dict:
    return {
        "id": response.id,
        "status": response.status,
        "last_question_id": response.last_question_id,
        "started_at": response.started_at,
        "updated_at": response.updated_at,
        "submitted_at": response.submitted_at,
        "answers": {a.question_id: a.value for a in response.answers},
    }


def list_responses(
    db: Session,
    form: Form,
    *,
    status_filter: Optional[str],
    page: int,
    page_size: int,
) -> dict:
    where = [Response.form_id == form.id]
    if status_filter in ("partial", "completed"):
        where.append(Response.status == status_filter)

    total = db.scalar(select(func.count(Response.id)).where(*where)) or 0
    rows = db.scalars(
        select(Response)
        .options(selectinload(Response.answers))
        .where(*where)
        .order_by(Response.started_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return {
        "items": [response_to_dict(r) for r in rows],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_response(db: Session, form: Form, response_id: str) -> Response:
    response = db.scalar(
        select(Response)
        .options(selectinload(Response.answers))
        .where(Response.id == response_id, Response.form_id == form.id)
    )
    if response is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Response not found")
    return response


def delete_response(db: Session, response: Response) -> None:
    """Delete a response and the files it owns (upload rows only SET NULL on cascade, so do it here)."""
    uploads = db.scalars(select(Upload).where(Upload.response_id == response.id)).all()
    upload_service.delete_files(list(uploads))
    for upload in uploads:
        db.delete(upload)
    db.delete(response)
    db.commit()
