"""Creator-facing form endpoints."""
from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..models import User
from ..schemas import FormCreate, FormListItem, FormOut, FormUpdate
from ..services import form_service

router = APIRouter(prefix="/api/forms", tags=["forms"])


@router.get("", response_model=list[FormListItem])
def list_forms(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return form_service.list_forms(db, user)


@router.post("", response_model=FormOut, status_code=201)
def create_form(
    body: FormCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return form_service.create_form(db, user, body.title)


@router.get("/{form_id}", response_model=FormOut)
def get_form(form_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return form_service.get_owned_form(db, user, form_id)


@router.patch("/{form_id}", response_model=FormOut)
def update_form(
    form_id: str,
    body: FormUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    form = form_service.get_owned_form(db, user, form_id)
    return form_service.update_form(db, form, body)


@router.post("/{form_id}/duplicate", response_model=FormOut, status_code=201)
def duplicate_form(form_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    form = form_service.get_owned_form(db, user, form_id)
    return form_service.duplicate_form(db, user, form)


@router.post("/{form_id}/publish", response_model=FormOut)
def publish_form(form_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    form = form_service.get_owned_form(db, user, form_id)
    return form_service.publish_form(db, form)


@router.post("/{form_id}/unpublish", response_model=FormOut)
def unpublish_form(form_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    form = form_service.get_owned_form(db, user, form_id)
    return form_service.unpublish_form(db, form)


@router.delete("/{form_id}", status_code=204)
def delete_form(form_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    form = form_service.get_owned_form(db, user, form_id)
    form_service.delete_form(db, form)
    return Response(status_code=204)
