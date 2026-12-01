"""Public (no auth) endpoints used by the respondent flow."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from ..schemas import AnswersPatch, PublicFormOut, ResponseStarted
from ..services import response_service

router = APIRouter(prefix="/api/public/forms", tags=["public"])


@router.get("/{slug}", response_model=PublicFormOut)
def get_public_form(slug: str, db: Session = Depends(get_db)):
    return response_service.get_published_form(db, slug)


@router.post("/{slug}/responses", response_model=ResponseStarted, status_code=201)
def start_response(slug: str, db: Session = Depends(get_db)):
    form = response_service.get_published_form(db, slug)
    return response_service.start_response(db, form)


@router.patch("/{slug}/responses/{response_id}")
def save_partial(slug: str, response_id: str, body: AnswersPatch, db: Session = Depends(get_db)):
    form = response_service.get_published_form(db, slug)
    response = response_service.get_open_response(db, form, response_id)
    response_service.save_partial(db, form, response, body.answers, body.last_question_id)
    return {"status": response.status}


@router.post("/{slug}/responses/{response_id}/submit")
def submit_response(
    slug: str,
    response_id: str,
    body: AnswersPatch | None = None,
    db: Session = Depends(get_db),
):
    form = response_service.get_published_form(db, slug)
    response = response_service.get_open_response(db, form, response_id)
    response_service.submit(db, form, response, body.answers if body else {})
    return {"status": response.status}
