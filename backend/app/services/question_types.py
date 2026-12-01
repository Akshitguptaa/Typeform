"""Per-type question configuration: defaults and normalisation of `properties`.

Answer value shapes (stored as JSON in `answers.value`):
  short_text / long_text / email   -> str
  number                           -> int | float
  yes_no                           -> bool
  rating                           -> int (1..rating_max)
  dropdown                         -> str (one of choices)
  multiple_choice                  -> str, or list[str] when allow_multiple
  file_upload                      -> {"id", "name", "size", "mime"}  (references an uploads row)
"""
from __future__ import annotations

from typing import Any

CHOICE_TYPES = ("multiple_choice", "dropdown")
TEXT_TYPES = ("short_text", "long_text", "email")

MAX_CHOICES = 26  # A-Z keyboard shortcuts in the respondent UI
DEFAULT_RATING_MAX = 5
DEFAULT_MAX_FILE_MB = 10
HARD_MAX_FILE_MB = 25


def _clean_choices(raw: Any) -> list[str]:
    """Trim, drop blanks, drop duplicates (answers/logic key on the label)."""
    seen: list[str] = []
    for item in raw if isinstance(raw, list) else []:
        label = str(item).strip()
        if label and label not in seen:
            seen.append(label)
    return seen[:MAX_CHOICES]


def _num_or_none(value: Any):
    if value is None or value == "":
        return None
    try:
        num = float(value)
    except (TypeError, ValueError):
        return None
    return int(num) if num.is_integer() else num


def normalize_properties(qtype: str, props: dict[str, Any] | None) -> dict[str, Any]:
    """Return only the keys that make sense for `qtype`, with safe defaults."""
    props = props or {}
    if qtype in TEXT_TYPES:
        return {"placeholder": str(props.get("placeholder", ""))[:200]}
    if qtype == "number":
        return {
            "placeholder": str(props.get("placeholder", ""))[:200],
            "min": _num_or_none(props.get("min")),
            "max": _num_or_none(props.get("max")),
        }
    if qtype in CHOICE_TYPES:
        out: dict[str, Any] = {"choices": _clean_choices(props.get("choices"))}
        if qtype == "multiple_choice":
            out["allow_multiple"] = bool(props.get("allow_multiple", False))
        return out
    if qtype == "rating":
        try:
            rating_max = int(props.get("rating_max", DEFAULT_RATING_MAX))
        except (TypeError, ValueError):
            rating_max = DEFAULT_RATING_MAX
        return {"rating_max": min(max(rating_max, 3), 10)}
    if qtype == "file_upload":
        try:
            max_mb = float(props.get("max_size_mb", DEFAULT_MAX_FILE_MB))
        except (TypeError, ValueError):
            max_mb = DEFAULT_MAX_FILE_MB
        allowed = props.get("allowed_extensions") or []
        exts = [
            str(e).strip().lower().lstrip(".")
            for e in (allowed if isinstance(allowed, list) else [])
            if str(e).strip()
        ]
        return {
            "max_size_mb": min(max(max_mb, 0.1), HARD_MAX_FILE_MB),
            "allowed_extensions": exts,
        }
    # yes_no and anything without options
    return {}
