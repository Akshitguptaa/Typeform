"""Seed demo data so the app is immediately usable.

Runs automatically on startup when the database has no forms (set SEED_ON_START=0 to disable),
or manually:  python -m app.seed
Creates three published forms (all 9 question types, branching logic, custom themes), one draft,
and ~20 responses per published form (mix of completed and abandoned).
"""
from __future__ import annotations

import random
from datetime import datetime, timedelta, timezone
from typing import Any, Callable

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .db import UPLOAD_DIR, Base, SessionLocal, engine
from .deps import get_or_create_default_user
from .models import Answer, Form, Question, Response, Upload, User, new_id
from .services import form_service
from .services.logic import next_target
from .services.question_types import normalize_properties

RESPONSES_PER_FORM = 20
FILE_MARKER = "__file__"

FIRST = ["Aarav", "Maya", "Liam", "Sofia", "Noah", "Zara", "Ethan", "Isha", "Lucas", "Mia", "Omar", "Priya"]
LAST = ["Sharma", "Chen", "Patel", "Garcia", "Kim", "Nguyen", "Smith", "Rossi", "Khan", "Silva"]


def _pick(*items: str) -> Callable[[random.Random], str]:
    return lambda rng: rng.choice(items)


def _name(rng: random.Random) -> str:
    return f"{rng.choice(FIRST)} {rng.choice(LAST)}"


def _email(rng: random.Random) -> str:
    return f"{rng.choice(FIRST)}.{rng.choice(LAST)}{rng.randint(1, 99)}@example.com".lower()


def _text(*sentences: str) -> Callable[[random.Random], str]:
    return lambda rng: rng.choice(sentences)


def _file(*names: str) -> Callable[[random.Random], dict]:
    return lambda rng: {FILE_MARKER: rng.choice(names)}


def _rule(op: str, value: Any, goto: str) -> dict:
    return {"op": op, "value": value, "goto": goto}


# --------------------------------------------------------------------------- form definitions
# Each question: (id, type, title, required, properties, logic, description, answer generator)


def _feedback_form() -> dict:
    return {
        "slug": "customer-feedback",
        "title": "Customer Feedback Survey",
        "welcome": {
            "enabled": True,
            "title": "Tell us how we did",
            "description": "It takes about a minute and helps us improve.",
            "button_text": "Start",
        },
        "thank_you": {
            "title": "Thank you!",
            "description": "Your feedback has been recorded.",
            "button_text": "",
            "button_url": "",
        },
        "theme": {},
        "questions": [
            ("fb1", "short_text", "What's your name?", True, {"placeholder": "Type your answer here..."}, {}, "", _name),
            ("fb2", "email", "What's your email address?", True, {"placeholder": "name@example.com"}, {}, "We'll only use it to follow up.", _email),
            ("fb3", "rating", "How would you rate your overall experience?", True, {"rating_max": 5}, {}, "", lambda rng: rng.choice([3, 4, 4, 5, 5, 5, 2, 1])),
            (
                "fb4", "multiple_choice", "What did you like the most?", False,
                {"choices": ["Design", "Speed", "Customer support", "Pricing"], "allow_multiple": True}, {}, "Choose as many as you like.",
                lambda rng: rng.sample(["Design", "Speed", "Customer support", "Pricing"], rng.randint(1, 3)),
            ),
            (
                "fb5", "yes_no", "Would you recommend us to a friend?", True, {},
                # Happy customers skip the "what went wrong" follow-up.
                {"rules": [_rule("equals", "yes", "fb7")], "default_goto": None}, "",
                lambda rng: rng.random() < 0.7,
            ),
            (
                "fb6", "long_text", "Sorry to hear that. What could we do better?", True, {"placeholder": "Tell us more..."}, {}, "",
                _text("Support was slow to reply.", "Pricing feels high for the features.", "The onboarding was confusing."),
            ),
            ("fb7", "dropdown", "How did you hear about us?", False, {"choices": ["Search engine", "Social media", "A friend", "Other"]}, {}, "", _pick("Search engine", "Social media", "A friend", "Other")),
            ("fb8", "long_text", "Anything else you'd like to share?", False, {}, {}, "", _text("Keep up the great work!", "Love the new features.", "Please add a mobile app.")),
        ],
    }


def _event_form() -> dict:
    return {
        "slug": "event-registration",
        "title": "Tech Summit 2027 Registration",
        "welcome": {
            "enabled": True,
            "title": "Tech Summit 2027",
            "description": "Reserve your seat for two days of talks and workshops.",
            "button_text": "Register",
        },
        "thank_you": {
            "title": "You're registered!",
            "description": "A confirmation email is on its way.",
            "button_text": "",
            "button_url": "",
        },
        "theme": {
            "mode": "dark",
            "font": "Playfair Display",
            "background_color": "#0B1020",
            "question_color": "#F4F1EA",
            "answer_color": "#F5C26B",
            "button_color": "#F5C26B",
            "button_text_color": "#0B1020",
        },
        "questions": [
            ("ev1", "short_text", "What's your full name?", True, {}, {}, "", _name),
            ("ev2", "email", "Where should we send your ticket?", True, {}, {}, "", _email),
            ("ev3", "number", "How many guests are you bringing?", True, {"min": 0, "max": 5}, {}, "Not including yourself (max 5).", lambda rng: rng.randint(0, 3)),
            (
                "ev4", "multiple_choice", "Which sessions will you attend?", True,
                {"choices": ["Keynote", "AI workshop", "Design systems", "Startup panel", "Networking dinner"], "allow_multiple": True}, {}, "",
                lambda rng: rng.sample(["Keynote", "AI workshop", "Design systems", "Startup panel", "Networking dinner"], rng.randint(1, 4)),
            ),
            ("ev5", "dropdown", "What's your T-shirt size?", False, {"choices": ["XS", "S", "M", "L", "XL"]}, {}, "", _pick("S", "M", "M", "L", "XL")),
            (
                "ev6", "yes_no", "Do you have any dietary restrictions?", True, {},
                {"rules": [_rule("equals", "no", "end")], "default_goto": None}, "",
                lambda rng: rng.random() < 0.3,
            ),
            ("ev7", "long_text", "Please describe your dietary needs.", True, {}, {}, "", _text("Vegetarian", "Vegan, no nuts", "Gluten free", "Halal")),
        ],
    }


def _job_form() -> dict:
    return {
        "slug": "job-application",
        "title": "Frontend Engineer Application",
        "welcome": {
            "enabled": True,
            "title": "Join our team",
            "description": "Tell us about yourself. We read every application.",
            "button_text": "Apply now",
        },
        "thank_you": {
            "title": "Application received",
            "description": "We'll get back to you within a week.",
            "button_text": "",
            "button_url": "",
        },
        "theme": {
            "mode": "light",
            "font": "Poppins",
            "background_color": "#F3F0FF",
            "question_color": "#1E1B4B",
            "answer_color": "#6D28D9",
            "button_color": "#6D28D9",
            "button_text_color": "#FFFFFF",
        },
        "questions": [
            ("jb1", "short_text", "What's your name?", True, {}, {}, "", _name),
            ("jb2", "email", "What's your email address?", True, {}, {}, "", _email),
            ("jb3", "number", "How many years of professional experience do you have?", True, {"min": 0, "max": 40}, {}, "", lambda rng: rng.randint(0, 12)),
            ("jb4", "dropdown", "Which role are you applying for?", True, {"choices": ["Junior Engineer", "Engineer", "Senior Engineer", "Staff Engineer"]}, {}, "", _pick("Junior Engineer", "Engineer", "Engineer", "Senior Engineer", "Staff Engineer")),
            ("jb5", "rating", "How confident are you with React?", True, {"rating_max": 10}, {}, "1 is a beginner, 10 is an expert.", lambda rng: rng.randint(4, 10)),
            ("jb6", "long_text", "Why do you want to join us?", True, {"placeholder": "Tell us what excites you..."}, {}, "", _text("I love building polished product UIs.", "Your engineering culture stands out.", "I want to work on developer tools.")),
            (
                "jb7", "file_upload", "Upload your resume", True,
                {"max_size_mb": 5, "allowed_extensions": ["pdf", "doc", "docx"]}, {}, "PDF or Word, up to 5 MB.",
                _file("resume.pdf", "cv_final.pdf", "profile.docx"),
            ),
        ],
    }


DRAFT_FORM = {
    "slug": None,
    "title": "Product Survey (draft)",
    "welcome": {},
    "thank_you": {},
    "theme": {},
    "questions": [
        ("pd1", "yes_no", "Do you use our product weekly?", True, {}, {}, "", lambda rng: True),
        ("pd2", "long_text", "What would you change first?", False, {}, {}, "", lambda rng: ""),
    ],
}


# --------------------------------------------------------------------------- builders


def _create_form(db: Session, user: User, spec: dict, published: bool) -> Form:
    fields = form_service.default_form_fields()
    form = Form(
        user_id=user.id,
        title=spec["title"],
        status="published" if published else "draft",
        slug=spec["slug"],
        welcome={**fields["welcome"], **spec["welcome"]},
        thank_you={**fields["thank_you"], **spec["thank_you"]},
        theme={**fields["theme"], **spec["theme"]},
        published_at=datetime.now(timezone.utc) if published else None,
    )
    for idx, (qid, qtype, title, required, props, logic, desc, _gen) in enumerate(spec["questions"]):
        form.questions.append(
            Question(
                id=qid, position=idx, type=qtype, title=title, description=desc, required=required,
                properties=normalize_properties(qtype, props), logic=logic,
            )
        )
    db.add(form)
    db.flush()
    return form


def _store_sample_file(db: Session, form: Form, response: Response, question_id: str, filename: str) -> dict:
    content = f"Sample file for demo data: {filename}\n".encode()
    stored = new_id()
    (UPLOAD_DIR / stored).write_bytes(content)
    upload = Upload(
        form_id=form.id, response_id=response.id, question_id=question_id, original_name=filename,
        stored_name=stored, mime="application/octet-stream", size=len(content),
    )
    db.add(upload)
    db.flush()
    return {"id": upload.id, "name": upload.original_name, "size": upload.size, "mime": upload.mime}


def _generate_responses(db: Session, form: Form, spec: dict, rng: random.Random, count: int) -> None:
    """Simulate respondents walking the form along its real logic path; ~30% abandon part-way."""
    questions = form.questions
    index_of = {q.id: i for i, q in enumerate(questions)}
    gens = {row[0]: row[7] for row in spec["questions"]}
    now = datetime.now(timezone.utc)

    for _ in range(count):
        abandons = rng.random() < 0.3
        stop_after = rng.randint(0, max(len(questions) - 2, 0)) if abandons else None
        started = now - timedelta(days=rng.uniform(0, 14), hours=rng.uniform(0, 12))
        response = Response(form_id=form.id, started_at=started)
        db.add(response)
        db.flush()

        answers: dict[str, Any] = {}
        idx, steps, stopped_at = 0, 0, None
        while True:
            q = questions[idx]
            if stop_after is not None and steps == stop_after:
                stopped_at = q.id
                break
            value = gens[q.id](rng) if (q.required or rng.random() < 0.85) else None
            if isinstance(value, dict) and FILE_MARKER in value:
                value = _store_sample_file(db, form, response, q.id, value[FILE_MARKER])
            if value not in (None, ""):
                answers[q.id] = value
            steps += 1
            target = next_target(questions, idx, answers)
            if target == "end":
                last = q.id
                break
            idx = index_of[target]

        for qid, value in answers.items():
            response.answers.append(Answer(question_id=qid, value=value))
        if stopped_at is None:  # reached the end
            response.status = "completed"
            response.last_question_id = last
            response.submitted_at = started + timedelta(seconds=rng.randint(35, 280))
            response.updated_at = response.submitted_at
        else:
            response.status = "partial"
            response.last_question_id = stopped_at
            response.updated_at = started + timedelta(seconds=rng.randint(5, 90))


def seed_if_empty(db: Session) -> bool:
    """Seed demo data once. Returns True if anything was created."""
    if db.scalar(select(func.count(Form.id))) or 0:
        return False
    user = get_or_create_default_user(db)
    rng = random.Random(2027)  # deterministic demo data
    for builder in (_feedback_form, _event_form, _job_form):
        spec = builder()
        form = _create_form(db, user, spec, published=True)
        _generate_responses(db, form, spec, rng, RESPONSES_PER_FORM)
    _create_form(db, user, DRAFT_FORM, published=False)
    db.commit()
    return True


def main() -> None:
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        print("Seeded demo data." if seed_if_empty(db) else "Database already has forms; nothing to seed.")


if __name__ == "__main__":
    main()
