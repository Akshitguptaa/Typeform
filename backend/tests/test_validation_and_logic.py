"""Unit tests for answer validation and branching logic (no HTTP)."""
from types import SimpleNamespace

import pytest

from app.services.logic import resolve_path, rule_matches
from app.services.validation import is_empty, validate_answers


def q(id, type_, required=False, **props):
    return SimpleNamespace(id=id, type=type_, required=required, properties=props, logic={})


@pytest.mark.parametrize(
    "question,value,ok",
    [
        (q("a", "short_text"), "hello", True),
        (q("a", "short_text"), 5, False),
        (q("a", "email"), "a@b.co", True),
        (q("a", "email"), "not-an-email", False),
        (q("a", "number", min=1, max=10), 5, True),
        (q("a", "number", min=1, max=10), 11, False),
        (q("a", "number"), True, False),  # bool is not a number
        (q("a", "yes_no"), False, True),
        (q("a", "yes_no"), "no", False),
        (q("a", "rating", rating_max=5), 5, True),
        (q("a", "rating", rating_max=5), 6, False),
        (q("a", "dropdown", choices=["x", "y"]), "x", True),
        (q("a", "dropdown", choices=["x", "y"]), "z", False),
        (q("a", "multiple_choice", choices=["x", "y"], allow_multiple=True), ["x", "y"], True),
        (q("a", "multiple_choice", choices=["x", "y"], allow_multiple=True), ["x", "x"], False),
        (q("a", "multiple_choice", choices=["x", "y"]), "x", True),
        (q("a", "multiple_choice", choices=["x", "y"]), ["x"], False),
    ],
)
def test_type_validation(question, value, ok):
    assert (validate_answers([question], {"a": value}) == {}) is ok


def test_required_only_enforced_for_given_ids():
    questions = [q("a", "short_text", required=True), q("b", "short_text", required=True)]
    assert validate_answers(questions, {}) == {}  # partial save
    assert set(validate_answers(questions, {}, enforce_required={"a"})) == {"a"}


def test_false_and_zero_are_answers():
    assert not is_empty(False) and not is_empty(0)
    assert is_empty("  ") and is_empty([]) and is_empty(None)
    assert validate_answers([q("a", "yes_no", required=True)], {"a": False}, enforce_required={"a"}) == {}


def make_logic_form():
    def lq(id, **logic):
        return SimpleNamespace(id=id, logic=logic)

    return [
        lq("a", rules=[{"op": "equals", "value": "Yes", "goto": "c"}]),
        lq("b"),
        lq("c", rules=[{"op": "less_than", "value": 3, "goto": "end"}], default_goto="e"),
        lq("d"),
        lq("e"),
    ]


def test_path_follows_rules_default_and_end():
    qs = make_logic_form()
    assert resolve_path(qs, {"a": "yes"}) == ["a", "c", "e"]  # case-insensitive match, default_goto
    assert resolve_path(qs, {"a": "No"}) == ["a", "b", "c", "e"]
    assert resolve_path(qs, {"a": "yes", "c": 2}) == ["a", "c"]  # jump to end
    assert resolve_path([], {}) == []


def test_stale_backward_target_is_ignored():
    qs = [SimpleNamespace(id="a", logic={"rules": [{"op": "equals", "value": "x", "goto": "a"}]}), SimpleNamespace(id="b", logic={})]
    assert resolve_path(qs, {"a": "x"}) == ["a", "b"]  # cannot loop


@pytest.mark.parametrize(
    "op,expected,answer,result",
    [
        ("equals", True, True, True),
        ("equals", "no", False, True),
        ("contains", "b", ["a", "b"], True),
        ("equals", ["b", "a"], ["a", "b"], True),
        ("greater_than", "3", 5, True),
        ("equals", "x", None, False),  # unanswered never matches value operators
        ("is_not_answered", None, "", True),
        ("is_answered", None, 0, True),
    ],
)
def test_rule_matches(op, expected, answer, result):
    assert rule_matches(op, expected, answer) is result
