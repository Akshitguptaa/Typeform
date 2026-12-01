"""Form-level business logic (CRUD, duplicate, publish)."""
from __future__ import annotations

import copy
import secrets
from datetime import datetime, timezone
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from ..models import Form, Question, Response, User, new_id
from ..schemas import FormUpdate

DEFAULT_WELCOME = {
    "enabled": False,
    "title": "Welcome",
    "description": "",
    "button_text": "Start",
}

DEFAULT_THANK_YOU = {
    "title": "Thanks for completing this form!",
    "description": "Your response has been recorded.",
    "button_text": "",
    "button_url": "",
}

DEFAULT_THEME = {
    "mode": "light",
    "font": "Inter",
    "background_color": "#FFFFFF",
    "background_image": None,
    "question_color": "#191919",
    "answer_color": "#0445AF",
    "button_color": "#0445AF",
    "button_text_color": "#FFFFFF",
}


def default_form_fields() -> dict:
    return {
        "welcome": copy.deepcopy(DEFAULT_WELCOME),
        "thank_you": copy.deepcopy(DEFAULT_THANK_YOU),
        "theme": copy.deepcopy(DEFAULT_THEME),
    }


def get_owned_form(db: Session, user: User, form_id: str) -> Form:
    form = db.scalar(
        select(Form)
        .options(selectinload(Form.questions))
        .where(Form.id == form_id, Form.user_id == user.id)
    )
    if form is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Form not found")
    return form


def list_forms(db: Session, user: User) -> list[dict]:
    """Forms with response/question counts computed in SQL (no N+1)."""
    resp_total = (
        select(Response.form_id, func.count(Response.id).label("total"))
        .group_by(Response.form_id)
        .subquery()
    )
    resp_done = (
        select(Response.form_id, func.count(Response.id).label("done"))
        .where(Response.status == "completed")
        .group_by(Response.form_id)
        .subquery()
    )
    q_count = (
        select(Question.form_id, func.count(Question.id).label("n"))
        .group_by(Question.form_id)
        .subquery()
    )
    rows = db.execute(
        select(
            Form,
            func.coalesce(resp_total.c.total, 0),
            func.coalesce(resp_done.c.done, 0),
            func.coalesce(q_count.c.n, 0),
        )
        .outerjoin(resp_total, resp_total.c.form_id == Form.id)
        .outerjoin(resp_done, resp_done.c.form_id == Form.id)
        .outerjoin(q_count, q_count.c.form_id == Form.id)
        .where(Form.user_id == user.id)
        .order_by(Form.updated_at.desc())
    ).all()
    return [
        {
            "id": f.id,
            "title": f.title,
            "status": f.status,
            "slug": f.slug,
            "response_count": total,
            "completed_count": done,
            "question_count": n,
            "created_at": f.created_at,
            "updated_at": f.updated_at,
            "published_at": f.published_at,
        }
        for f, total, done, n in rows
    ]


def create_form(db: Session, user: User, title: str) -> Form:
    form = Form(user_id=user.id, title=title.strip() or "Untitled form", **default_form_fields())
    db.add(form)
    db.commit()
    db.refresh(form)
    return form


def update_form(db: Session, form: Form, data: FormUpdate) -> Form:
    patch = data.model_dump(exclude_unset=True)
    if "title" in patch:
        form.title = (patch["title"] or "").strip() or "Untitled form"
    # JSON columns are replaced wholesale; merge over defaults so a partial theme stays valid.
    if patch.get("welcome") is not None:
        form.welcome = {**DEFAULT_WELCOME, **patch["welcome"]}
    if patch.get("thank_you") is not None:
        form.thank_you = {**DEFAULT_THANK_YOU, **patch["thank_you"]}
    if patch.get("theme") is not None:
        form.theme = {**DEFAULT_THEME, **patch["theme"]}
    form.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(form)
    return form


def delete_form(db: Session, form: Form) -> None:
    db.delete(form)
    db.commit()
