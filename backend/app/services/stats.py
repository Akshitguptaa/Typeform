"""Aggregate statistics for the Results > Summary view."""
from __future__ import annotations

from collections import Counter, defaultdict
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Answer, Form, Question, Response
from .validation import is_empty

SAMPLE_SIZE = 5


def _question_stats(q: Question, values: list[Any]) -> dict:
    """Type-specific summary of the non-empty answers to one question."""
    props = q.properties or {}
    stats: dict[str, Any] = {"answered": len(values)}

    if q.type in ("multiple_choice", "dropdown"):
        counts: Counter = Counter()
        for v in values:
            counts.update(v if isinstance(v, list) else [v])
        # Keep the question's own choice order and include choices nobody picked.
        stats["choices"] = [{"label": c, "count": counts.get(c, 0)} for c in props.get("choices", [])]
    elif q.type == "yes_no":
        yes = sum(1 for v in values if v is True)
        stats["yes"], stats["no"] = yes, len(values) - yes
    elif q.type == "rating":
        top = int(props.get("rating_max", 5))
        dist = Counter(values)
        stats["rating_max"] = top
        stats["distribution"] = [{"label": str(i), "count": dist.get(i, 0)} for i in range(1, top + 1)]
        stats["average"] = round(sum(values) / len(values), 2) if values else None
    elif q.type == "number":
        stats["min"] = min(values) if values else None
        stats["max"] = max(values) if values else None
        stats["average"] = round(sum(values) / len(values), 2) if values else None
    elif q.type in ("short_text", "long_text", "email"):
        stats["samples"] = [str(v)[:200] for v in values[-SAMPLE_SIZE:]][::-1]
    return stats


def form_summary(db: Session, form: Form) -> dict:
    responses = db.scalars(select(Response).where(Response.form_id == form.id)).all()
    completed = [r for r in responses if r.status == "completed"]
    partial = [r for r in responses if r.status == "partial"]

    durations = [
        (r.submitted_at - r.started_at).total_seconds()
        for r in completed
        if r.submitted_at and r.started_at
    ]

    # Where did abandoned respondents stop? A partial with no recorded progress left on question 1.
    first_id = form.questions[0].id if form.questions else None
    dropped = Counter((r.last_question_id or first_id) for r in partial)

    # answers grouped per question (oldest first so "latest samples" are at the end)
    rows = db.execute(
        select(Answer.question_id, Answer.value)
        .join(Response, Response.id == Answer.response_id)
        .where(Response.form_id == form.id)
        .order_by(Response.started_at)
    ).all()
    by_question: dict[str, list[Any]] = defaultdict(list)
    for qid, value in rows:
        if not is_empty(value):
            by_question[qid].append(value)

    total = len(responses)
    return {
        "total_responses": total,
        "completed": len(completed),
        "partial": len(partial),
        "completion_rate": round(len(completed) / total, 4) if total else 0.0,
        "average_completion_seconds": round(sum(durations) / len(durations), 1) if durations else None,
        "questions": [
            {
                "id": q.id,
                "title": q.title,
                "type": q.type,
                "required": q.required,
                "dropped_here": dropped.get(q.id, 0),
                **_question_stats(q, by_question.get(q.id, [])),
            }
            for q in form.questions
        ],
    }
