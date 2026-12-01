"""Server-side answer validation. The server is the source of truth; the client mirrors it for UX.

`validate_answers` returns {question_id: message}. An empty dict means every answer is valid.
"""
from __future__ import annotations

import re
from typing import Any, Callable, Iterable, Optional, Protocol

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

MAX_SHORT_TEXT = 500
MAX_LONG_TEXT = 10_000

REQUIRED_MSG = "This field is required"

# Receives the file answer dict, returns an error message or None (DB ownership/size/type checks).
FileChecker = Callable[[Any, dict], Optional[str]]


class QuestionLike(Protocol):
    id: str
    type: str
    required: bool
    properties: dict


def is_empty(value: Any) -> bool:
    """False and 0 are real answers (yes/no, number); only blank-ish values are empty."""
    if value is None:
        return True
    if isinstance(value, str):
        return value.strip() == ""
    if isinstance(value, (list, dict)):
        return len(value) == 0
    return False


def _is_number(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def validate_answer(q: QuestionLike, value: Any, file_checker: Optional[FileChecker] = None) -> Optional[str]:
    """Type-check one non-empty answer. Returns an error message or None."""
    props = q.properties or {}
    t = q.type

    if t in ("short_text", "long_text"):
        if not isinstance(value, str):
            return "Please enter text"
        limit = MAX_SHORT_TEXT if t == "short_text" else MAX_LONG_TEXT
        if len(value) > limit:
            return f"Please keep this under {limit} characters"
        return None

    if t == "email":
        if not isinstance(value, str) or not EMAIL_RE.match(value.strip()):
            return "Hmm... that email doesn't look right"
        return None

    if t == "number":
        if not _is_number(value):
            return "Please enter a number"
        lo, hi = props.get("min"), props.get("max")
        if lo is not None and value < lo:
            return f"Please enter a number of at least {lo}"
        if hi is not None and value > hi:
            return f"Please enter a number no greater than {hi}"
        return None

    if t == "yes_no":
        return None if isinstance(value, bool) else "Please choose Yes or No"

    if t == "rating":
        top = int(props.get("rating_max", 5))
        if not isinstance(value, int) or isinstance(value, bool) or not 1 <= value <= top:
            return f"Please choose a rating between 1 and {top}"
        return None

    if t == "dropdown":
        if not isinstance(value, str) or value not in props.get("choices", []):
            return "Please pick one of the options"
        return None

    if t == "multiple_choice":
        choices = props.get("choices", [])
        if props.get("allow_multiple"):
            ok = (
                isinstance(value, list)
                and all(isinstance(v, str) and v in choices for v in value)
                and len(set(value)) == len(value)
            )
            return None if ok else "Please pick from the available options"
        return None if isinstance(value, str) and value in choices else "Please pick one of the options"

    if t == "file_upload":
        if not isinstance(value, dict) or not isinstance(value.get("id"), str):
            return "Please upload a file"
        return file_checker(q, value) if file_checker else None

    return "Unsupported question type"


def validate_answers(
    questions: Iterable[QuestionLike],
    answers: dict[str, Any],
    *,
    enforce_required: Optional[set[str]] = None,
    file_checker: Optional[FileChecker] = None,
) -> dict[str, str]:
    """Validate `answers` against `questions`.

    - Present, non-empty answers are always type-checked (partial saves rely on this).
    - Required-ness is only enforced for ids in `enforce_required` (the questions on the
      respondent's actual path at submit time); pass None/empty to skip it for partial saves.
    """
    enforce_required = enforce_required or set()
    errors: dict[str, str] = {}
    for q in questions:
        value = answers.get(q.id)
        if is_empty(value):
            if q.required and q.id in enforce_required:
                errors[q.id] = REQUIRED_MSG
            continue
        message = validate_answer(q, value, file_checker)
        if message:
            errors[q.id] = message
    return errors
