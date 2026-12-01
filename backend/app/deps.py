"""Shared FastAPI dependencies."""
from fastapi import Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from .db import get_db
from .models import User

DEFAULT_CREATOR_EMAIL = "creator@typeform-clone.dev"


def get_or_create_default_user(db: Session) -> User:
    user = db.scalar(select(User).where(User.email == DEFAULT_CREATOR_EMAIL))
    if user is None:
        user = User(name="Default Creator", email=DEFAULT_CREATOR_EMAIL)
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


def get_current_user(db: Session = Depends(get_db)) -> User:
    """Creator auth is simplified: everyone is the single default creator."""
    return get_or_create_default_user(db)
