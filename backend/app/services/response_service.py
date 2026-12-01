"""Respondent-side lifecycle: start -> save partial answers -> submit.

A response is created `partial` on the respondent's first interaction and flipped to `completed`
on submit. That gives completion rate and per-question drop-off for free.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Optional

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..models import Answer, Form, Question, Response, Upload
from . import logic
from .validation import is_empty, validate_answers


def unprocessable(errors: dict[str, str]) -> HTTPException:
    return HTTPException(
        status.HTTP_422_UNPROCESSABLE_ENTITY,
        detail={"message": "Some answers need attention", "errors": errors},
    )


def get_published_form(db: Session, slug: str) -> Form:
    form = db.scalar(
        select(Form).options(selectinload(Form.questions)).where(Form.slug == slug, Form.status == "published")
    )
    if form is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "This form is not available")
    return form


def start_response(db: Session, form: Form) -> Response:
    response = Response(form_id=form.id)
    db.add(response)
    db.commit()
    db.refresh(response)
    return response


def get_open_response(db: Session, form: Form, response_id: str) -> Response:
    response = db.scalar(
        select(Response)
        .options(selectinload(Response.answers))
        .where(Response.id == response_id, Response.form_id == form.id)
    )
    if response is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Response not found")
    if response.status == "completed":
        raise HTTPException(status.HTTP_409_CONFLICT, "This response was already submitted")
    return response


def _file_checker(db: Session, form: Form, response: Response):
    """Build a checker that proves a file answer points at an upload made for this form/question."""

    def check(question: Question, value: dict) -> Optional[str]:
        upload = db.get(Upload, value["id"])
        if (
            upload is None
            or upload.form_id != form.id
            or upload.question_id != question.id
            or upload.response_id not in (None, response.id)
        ):
            return "That file could not be found, please upload it again"
        return None

    return check


def _merged_answers(response: Response, incoming: dict[str, Any], question_ids: set[str]) -> dict[str, Any]:
    """Stored answers overlaid with incoming ones. Unknown question ids are ignored."""
    merged = {a.question_id: a.value for a in response.answers if a.question_id in question_ids}
    for qid, value in incoming.items():
        if qid in question_ids:
            merged[qid] = value
    return merged


def _persist(db: Session, response: Response, answers: dict[str, Any]) -> None:
    """Make the answers table match `answers` exactly (upsert non-empty, delete empty/absent)."""
    existing = {a.question_id: a for a in response.answers}
    for qid, value in answers.items():
        if is_empty(value):
            continue
        if qid in existing:
            existing[qid].value = value
        else:
            response.answers.append(Answer(question_id=qid, value=value))
    for qid, row in existing.items():
        if is_empty(answers.get(qid)):
            response.answers.remove(row)
    # Link uploaded files to this response so they are owned by it from now on.
    for qid, value in answers.items():
        if isinstance(value, dict) and value.get("id"):
            upload = db.get(Upload, value["id"])
            if upload is not None and upload.response_id is None:
                upload.response_id = response.id


def save_partial(
    db: Session,
    form: Form,
    response: Response,
    incoming: dict[str, Any],
    last_question_id: Optional[str],
) -> Response:
    """Autosave as the respondent advances. Type-checks answers but does not enforce required."""
    question_ids = {q.id for q in form.questions}
    merged = _merged_answers(response, incoming, question_ids)
    errors = validate_answers(form.questions, merged, file_checker=_file_checker(db, form, response))
    if errors:
        raise unprocessable(errors)
    _persist(db, response, merged)
    if last_question_id in question_ids:
        response.last_question_id = last_question_id
    response.updated_at = datetime.now(timezone.utc)
    db.commit()
    return response


def submit(db: Session, form: Form, response: Response, incoming: dict[str, Any]) -> Response:
    """Final validation along the path the respondent's answers actually take through the logic."""
    question_ids = {q.id for q in form.questions}
    merged = _merged_answers(response, incoming, question_ids)
    path = logic.resolve_path(form.questions, merged)
    on_path = set(path)

    errors = validate_answers(
        form.questions,
        {qid: v for qid, v in merged.items() if qid in on_path},
        enforce_required=on_path,
        file_checker=_file_checker(db, form, response),
    )
    if errors:
        raise unprocessable(errors)

    # Answers to questions the logic skipped (e.g. answered, then went back and changed course) are dropped.
    final = {qid: v for qid, v in merged.items() if qid in on_path}
    _persist(db, response, final)
    now = datetime.now(timezone.utc)
    response.status = "completed"
    response.submitted_at = now
    response.updated_at = now
    response.last_question_id = path[-1] if path else None
    db.commit()
    return response
