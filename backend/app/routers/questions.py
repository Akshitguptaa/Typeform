"""Question endpoints (builder autosave target)."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..models import User
from ..schemas import FormOut, QuestionsBulkIn
from ..services import form_service, question_service

router = APIRouter(prefix="/api/forms", tags=["questions"])


@router.put("/{form_id}/questions", response_model=FormOut)
def save_questions(
    form_id: str,
    body: QuestionsBulkIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Replace the form's question list. Array order defines position."""
    form = form_service.get_owned_form(db, user, form_id)
    return question_service.save_questions(db, form, body.questions)
