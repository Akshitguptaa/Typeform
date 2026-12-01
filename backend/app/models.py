"""SQLAlchemy models. See README for the schema rationale."""
from __future__ import annotations

import secrets
from datetime import datetime, timezone
from typing import Any, Optional

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base

QUESTION_TYPES = (
    "short_text",
    "long_text",
    "multiple_choice",
    "dropdown",
    "email",
    "number",
    "yes_no",
    "rating",
    "file_upload",
)


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_id() -> str:
    """Short, URL-safe, unguessable id (used for questions, responses, uploads)."""
    return secrets.token_urlsafe(9)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(255), unique=True)

    forms: Mapped[list["Form"]] = relationship(back_populates="user")


class Form(Base):
    __tablename__ = "forms"
    __table_args__ = (Index("ix_forms_user_id", "user_id"),)

    id: Mapped[str] = mapped_column(String(16), primary_key=True, default=new_id)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(255), default="Untitled form")
    status: Mapped[str] = mapped_column(String(16), default="draft")  # draft | published
    slug: Mapped[Optional[str]] = mapped_column(String(32), unique=True, index=True, nullable=True)
    welcome: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)
    thank_you: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)
    theme: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
    published_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    user: Mapped[User] = relationship(back_populates="forms")
    questions: Mapped[list["Question"]] = relationship(
        back_populates="form",
        cascade="all, delete-orphan",
        order_by="Question.position",
    )
    responses: Mapped[list["Response"]] = relationship(back_populates="form", cascade="all, delete-orphan")


class Question(Base):
    __tablename__ = "questions"
    __table_args__ = (Index("ix_questions_form_position", "form_id", "position"),)

    id: Mapped[str] = mapped_column(String(16), primary_key=True, default=new_id)
    form_id: Mapped[str] = mapped_column(ForeignKey("forms.id", ondelete="CASCADE"))
    position: Mapped[int] = mapped_column(Integer, default=0)
    type: Mapped[str] = mapped_column(String(24))
    title: Mapped[str] = mapped_column(Text, default="")
    description: Mapped[str] = mapped_column(Text, default="")
    required: Mapped[bool] = mapped_column(Boolean, default=False)
    # Type-specific config: choices, allow_multiple, rating_max, placeholder, min/max, file limits...
    properties: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)
    # Branching: {"rules": [{"op": "equals", "value": "x", "goto": "<question id>|end"}], "default_goto": null}
    logic: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)

    form: Mapped[Form] = relationship(back_populates="questions")


class Response(Base):
    __tablename__ = "responses"
    __table_args__ = (Index("ix_responses_form_status", "form_id", "status"),)

    id: Mapped[str] = mapped_column(String(16), primary_key=True, default=new_id)
    form_id: Mapped[str] = mapped_column(ForeignKey("forms.id", ondelete="CASCADE"))
    status: Mapped[str] = mapped_column(String(16), default="partial")  # partial | completed
    last_question_id: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
    submitted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    form: Mapped[Form] = relationship(back_populates="responses")
    answers: Mapped[list["Answer"]] = relationship(back_populates="response", cascade="all, delete-orphan")


class Answer(Base):
    __tablename__ = "answers"
    __table_args__ = (
        UniqueConstraint("response_id", "question_id", name="uq_answer_response_question"),
        Index("ix_answers_response", "response_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    response_id: Mapped[str] = mapped_column(ForeignKey("responses.id", ondelete="CASCADE"))
    # Not a hard FK: deleting a question must not be blocked by (or silently wipe) historic answers.
    question_id: Mapped[str] = mapped_column(String(16))
    value: Mapped[Any] = mapped_column(JSON)

    response: Mapped[Response] = relationship(back_populates="answers")


class Upload(Base):
    __tablename__ = "uploads"
    __table_args__ = (Index("ix_uploads_response", "response_id"),)

    id: Mapped[str] = mapped_column(String(16), primary_key=True, default=new_id)
    form_id: Mapped[str] = mapped_column(ForeignKey("forms.id", ondelete="CASCADE"))
    response_id: Mapped[Optional[str]] = mapped_column(
        ForeignKey("responses.id", ondelete="SET NULL"), nullable=True
    )
    question_id: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    original_name: Mapped[str] = mapped_column(String(255))
    stored_name: Mapped[str] = mapped_column(String(255))
    mime: Mapped[str] = mapped_column(String(120), default="application/octet-stream")
    size: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
