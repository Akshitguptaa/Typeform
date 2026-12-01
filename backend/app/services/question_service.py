"""Bulk save of a form's questions (ordering, edits, deletes, logic) in one transaction."""
from __future__ import annotations

from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Form, Question, new_id
from ..schemas import QuestionIn, QuestionLogic
from .question_types import normalize_properties

MAX_QUESTIONS = 100
END = "end"


def _prune_logic(logic: QuestionLogic, position: int, order: dict[str, int]) -> dict:
    """Drop rules that can't be honoured.

    A jump is valid only if it goes to "end" or to a question *later* in the form.
    Forward-only jumps make loops impossible, so the respondent flow always terminates.
    Reordering or deleting questions can invalidate rules; we prune them here rather than
    failing an autosave, and the saved form is returned so the UI sees the result.
    """

    def valid(target: str | None) -> bool:
        return target == END or (target in order and order[target] > position)

    rules = [r.model_dump() for r in logic.rules if valid(r.goto)]
    default = logic.default_goto if valid(logic.default_goto) else None
    if not rules and default is None:
        return {}
    return {"rules": rules, "default_goto": default}


def save_questions(db: Session, form: Form, incoming: list[QuestionIn]) -> Form:
    if len(incoming) > MAX_QUESTIONS:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, f"A form can have at most {MAX_QUESTIONS} questions")

    # Give brand-new questions an id up front so logic can reference them in the same request.
    ids = [q.id or new_id() for q in incoming]
    if len(set(ids)) != len(ids):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Duplicate question ids")

    # An id that belongs to another form must never be hijacked.
    mine = {q.id for q in form.questions}
    foreign = db.scalars(select(Question.id).where(Question.id.in_(ids), Question.form_id != form.id)).all()
    if foreign:
        raise HTTPException(status.HTTP_409_CONFLICT, "Question id already used by another form")

    existing = {q.id: q for q in form.questions}
    order = {qid: idx for idx, qid in enumerate(ids)}

    for idx, (qid, data) in enumerate(zip(ids, incoming)):
        fields = {
            "position": idx,
            "type": data.type,
            "title": data.title,
            "description": data.description,
            "required": data.required,
            "properties": normalize_properties(data.type, data.properties),
            "logic": _prune_logic(data.logic, idx, order),
        }
        if qid in existing:
            for key, value in fields.items():
                setattr(existing[qid], key, value)
        else:
            form.questions.append(Question(id=qid, **fields))

    for qid in mine - set(ids):
        form.questions.remove(existing[qid])  # delete-orphan cascade removes the row

    form.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(form)
    form.questions.sort(key=lambda q: q.position)
    return form
