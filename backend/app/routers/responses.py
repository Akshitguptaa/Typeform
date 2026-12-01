"""Creator-facing results endpoints."""
from typing import Optional

from fastapi import APIRouter, Depends, Query, Request, Response as HttpResponse
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..models import User
from ..schemas import ResponseList, ResponseOut
from ..services import csv_export, form_service, results_service, stats

router = APIRouter(prefix="/api/forms", tags=["results"])


@router.get("/{form_id}/responses", response_model=ResponseList)
def list_responses(
    form_id: str,
    status: Optional[str] = Query(default=None, pattern="^(partial|completed)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    form = form_service.get_owned_form(db, user, form_id)
    return results_service.list_responses(db, form, status_filter=status, page=page, page_size=page_size)


@router.get("/{form_id}/responses.csv")
def export_csv(
    form_id: str,
    request: Request,
    status: Optional[str] = Query(default=None, pattern="^(partial|completed)$"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    form = form_service.get_owned_form(db, user, form_id)
    body = csv_export.build_csv(db, form, str(request.base_url).rstrip("/"), status)
    return HttpResponse(
        # BOM makes Excel open UTF-8 correctly.
        content="﻿" + body,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{csv_export.filename_for(form)}"'},
    )


@router.get("/{form_id}/responses/{response_id}", response_model=ResponseOut)
def get_response(
    form_id: str,
    response_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    form = form_service.get_owned_form(db, user, form_id)
    return results_service.response_to_dict(results_service.get_response(db, form, response_id))


@router.delete("/{form_id}/responses/{response_id}", status_code=204)
def delete_response(
    form_id: str,
    response_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    form = form_service.get_owned_form(db, user, form_id)
    results_service.delete_response(db, results_service.get_response(db, form, response_id))
    return HttpResponse(status_code=204)


@router.get("/{form_id}/summary")
def get_summary(form_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    form = form_service.get_owned_form(db, user, form_id)
    return stats.form_summary(db, form)
