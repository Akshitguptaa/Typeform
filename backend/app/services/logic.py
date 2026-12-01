"""Branching logic: decides which question comes next and which questions are on a path.

Rule shape (stored in `questions.logic`, mirrored by frontend/lib/logic.ts):
  {"rules": [{"op": "equals", "value": "Yes", "goto": "<question id>|end"}], "default_goto": null}

Evaluation: rules run in order, first match wins; otherwise `default_goto`; otherwise the next
question in order. Jumps are forward-only (enforced when questions are saved), so a path always ends.
"""
from __future__ import annotations

from typing import Any, Optional, Protocol, Sequence

from .validation import is_empty

END = "end"


class LogicQuestion(Protocol):
    id: str
    logic: dict


def _as_text(value: Any) -> str:
    return str(value).strip().lower()


def _to_number(value: Any) -> Optional[float]:
    if isinstance(value, bool):
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _as_bool(value: Any) -> Optional[bool]:
    if isinstance(value, bool):
        return value
    text = _as_text(value)
    if text in ("true", "yes"):
        return True
    if text in ("false", "no"):
        return False
    return None


def rule_matches(op: str, expected: Any, answer: Any) -> bool:
    """Does `answer` satisfy `op expected`? Unanswered questions only match the is_* operators."""
    if op == "is_answered":
        return not is_empty(answer)
    if op == "is_not_answered":
        return is_empty(answer)
    if is_empty(answer):
        return False

    if op in ("equals", "not_equals"):
        if isinstance(answer, bool):
            result = answer is _as_bool(expected)
        elif isinstance(answer, list):  # multi-select: same set of choices
            wanted = expected if isinstance(expected, list) else [expected]
            result = sorted(map(_as_text, answer)) == sorted(map(_as_text, wanted))
        elif _to_number(answer) is not None and _to_number(expected) is not None:
            result = _to_number(answer) == _to_number(expected)
        else:
            result = _as_text(answer) == _as_text(expected)
        return result if op == "equals" else not result

    if op == "contains":
        if isinstance(answer, list):
            return _as_text(expected) in map(_as_text, answer)
        return _as_text(expected) in _as_text(answer)

    if op in ("greater_than", "less_than"):
        a, b = _to_number(answer), _to_number(expected)
        if a is None or b is None:
            return False
        return a > b if op == "greater_than" else a < b

    return False


def next_target(questions: Sequence[LogicQuestion], index: int, answers: dict[str, Any]) -> Optional[str]:
    """Id of the next question after `questions[index]`, or END, given the answers so far."""
    q = questions[index]
    logic = q.logic or {}
    for rule in logic.get("rules", []):
        if rule_matches(rule.get("op", ""), rule.get("value"), answers.get(q.id)):
            return _clamp(rule.get("goto"), questions, index)
    default = logic.get("default_goto")
    if default:
        return _clamp(default, questions, index)
    return questions[index + 1].id if index + 1 < len(questions) else END


def _clamp(target: Optional[str], questions: Sequence[LogicQuestion], index: int) -> str:
    """Defend against stale data: an unknown or non-forward target falls back to the next question."""
    if target == END:
        return END
    ids = [q.id for q in questions]
    if target in ids and ids.index(target) > index:
        return target
    return questions[index + 1].id if index + 1 < len(questions) else END


def resolve_path(questions: Sequence[LogicQuestion], answers: dict[str, Any]) -> list[str]:
    """Ordered ids of the questions this respondent would actually have been shown."""
    path: list[str] = []
    index_of = {q.id: i for i, q in enumerate(questions)}
    index = 0 if questions else None
    while index is not None:
        path.append(questions[index].id)
        target = next_target(questions, index, answers)
        index = None if target == END else index_of[target]
    return path
