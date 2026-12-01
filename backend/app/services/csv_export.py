"""CSV export of a form's responses."""
from __future__ import annotations

import csv
import io
import re
from typing import Any, Optional

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..models import Form, Response

# Cells starting with these are treated as formulas by Excel/Sheets (CSV injection).
_FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


def _safe(text: str) -> str:
    return "'" + text if text.startswith(_FORMULA_PREFIXES) else text


def _format(value: Any, file_base_url: str) -> str:
    if value is None:
        return ""
    if isinstance(value, bool):
        return "Yes" if value else "No"
    if isinstance(value, list):
        return "; ".join(str(v) for v in value)
    if isinstance(value, dict):  # file answer
        name = value.get("name", "file")
        return f"{name} ({file_base_url}/api/uploads/{value.get('id')})" if value.get("id") else str(name)
    return str(value)


def _headers(form: Form) -> list[str]:
    """One column per question, titled by the question (made unique if titles repeat)."""
    seen: dict[str, int] = {}
    headers = []
    for idx, q in enumerate(form.questions, start=1):
        title = (q.title or f"Question {idx}").strip()
        seen[title] = seen.get(title, 0) + 1
        headers.append(title if seen[title] == 1 else f"{title} ({seen[title]})")
    return headers


def build_csv(db: Session, form: Form, file_base_url: str, status_filter: Optional[str] = None) -> str:
    query = (
        select(Response)
        .options(selectinload(Response.answers))
        .where(Response.form_id == form.id)
        .order_by(Response.started_at)
    )
    if status_filter in ("partial", "completed"):
        query = query.where(Response.status == status_filter)

    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(["Response ID", "Status", "Started at", "Submitted at", *_headers(form)])
    for r in db.scalars(query):
        answers = {a.question_id: a.value for a in r.answers}
        writer.writerow(
            [
                r.id,
                r.status,
                r.started_at.isoformat() if r.started_at else "",
                r.submitted_at.isoformat() if r.submitted_at else "",
                *[_safe(_format(answers.get(q.id), file_base_url)) for q in form.questions],
            ]
        )
    return out.getvalue()


def filename_for(form: Form) -> str:
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", form.title).strip("-").lower() or "form"
    return f"{slug}-responses.csv"
