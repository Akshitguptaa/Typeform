"""The demo data must be internally consistent: every seeded response passes the real validators."""
from sqlalchemy import select

from app.db import SessionLocal
from app.models import Form, Upload
from app.seed import seed_if_empty
from app.services.logic import resolve_path
from app.services.validation import validate_answers


def test_seed_is_valid_and_idempotent():
    with SessionLocal() as db:
        assert seed_if_empty(db) is True
        assert seed_if_empty(db) is False

        forms = db.scalars(select(Form)).all()
        assert sorted(f.status for f in forms) == ["draft", "published", "published", "published"]
        types = {q.type for f in forms for q in f.questions}
        assert len(types) == 9  # every question type is represented

        for form in forms:
            for response in form.responses:
                answers = {a.question_id: a.value for a in response.answers}
                path = set(resolve_path(form.questions, answers))
                assert set(answers) <= path  # nobody answered a question their logic skipped
                errors = validate_answers(
                    form.questions,
                    answers,
                    enforce_required=path if response.status == "completed" else None,
                    file_checker=lambda q, v: None if db.get(Upload, v["id"]) else "missing",
                )
                assert errors == {}, (form.slug, response.id, errors)
