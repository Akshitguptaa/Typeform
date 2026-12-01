"""Pydantic request/response models."""
from __future__ import annotations

from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

QuestionType = Literal[
    "short_text",
    "long_text",
    "multiple_choice",
    "dropdown",
    "email",
    "number",
    "yes_no",
    "rating",
    "file_upload",
]

LogicOp = Literal[
    "equals",
    "not_equals",
    "contains",
    "greater_than",
    "less_than",
    "is_answered",
    "is_not_answered",
]


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# --------------------------------------------------------------------------- logic


class LogicRule(BaseModel):
    op: LogicOp
    value: Any = None
    goto: str  # a question id or the literal "end"


class QuestionLogic(BaseModel):
    rules: list[LogicRule] = Field(default_factory=list)
    default_goto: Optional[str] = None  # None means "next question in order"


# --------------------------------------------------------------------------- questions


class QuestionIn(BaseModel):
    id: Optional[str] = None  # absent for brand-new questions
    type: QuestionType
    title: str = ""
    description: str = ""
    required: bool = False
    properties: dict[str, Any] = Field(default_factory=dict)
    logic: QuestionLogic = Field(default_factory=QuestionLogic)


class QuestionOut(ORM):
    id: str
    position: int
    type: QuestionType
    title: str
    description: str
    required: bool
    properties: dict[str, Any]
    logic: dict[str, Any]


class QuestionsBulkIn(BaseModel):
    """Ordered list: array index becomes the position."""

    questions: list[QuestionIn]


# --------------------------------------------------------------------------- forms


class FormCreate(BaseModel):
    title: str = "Untitled form"


class FormUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    welcome: Optional[dict[str, Any]] = None
    thank_you: Optional[dict[str, Any]] = None
    theme: Optional[dict[str, Any]] = None


class FormListItem(ORM):
    id: str
    title: str
    status: str
    slug: Optional[str]
    response_count: int
    completed_count: int
    question_count: int
    theme: dict[str, Any]  # lets the dashboard draw a themed thumbnail
    created_at: datetime
    updated_at: datetime
    published_at: Optional[datetime]


class FormOut(ORM):
    id: str
    title: str
    status: str
    slug: Optional[str]
    welcome: dict[str, Any]
    thank_you: dict[str, Any]
    theme: dict[str, Any]
    created_at: datetime
    updated_at: datetime
    published_at: Optional[datetime]
    questions: list[QuestionOut]


class PublicFormOut(ORM):
    """What a respondent is allowed to see."""

    slug: str
    title: str
    welcome: dict[str, Any]
    thank_you: dict[str, Any]
    theme: dict[str, Any]
    questions: list[QuestionOut]


# --------------------------------------------------------------------------- responses


class AnswersPatch(BaseModel):
    answers: dict[str, Any] = Field(default_factory=dict)  # question_id -> value
    last_question_id: Optional[str] = None


class ResponseStarted(BaseModel):
    id: str


class ResponseOut(BaseModel):
    id: str
    status: str
    last_question_id: Optional[str]
    started_at: datetime
    updated_at: datetime
    submitted_at: Optional[datetime]
    answers: dict[str, Any]


class ResponseList(BaseModel):
    items: list[ResponseOut]
    total: int
    page: int
    page_size: int


class UploadOut(BaseModel):
    id: str
    name: str
    size: int
    mime: str
    url: str
