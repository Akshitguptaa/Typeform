"""Upload and download endpoints."""
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi import Form as FormField
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..models import Upload, User
from ..schemas import UploadOut
from ..services import form_service, response_service, upload_service

router = APIRouter(tags=["uploads"])


@router.post("/api/public/forms/{slug}/uploads", response_model=UploadOut, status_code=201)
def upload_answer_file(
    slug: str,
    question_id: str = FormField(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """Respondent uploads a file for a file_upload question. The returned id goes in the answer."""
    form = response_service.get_published_form(db, slug)
    return upload_service.to_out(upload_service.save_answer_file(db, form, question_id, file))


@router.post("/api/forms/{form_id}/background", response_model=UploadOut, status_code=201)
def upload_background(
    form_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Creator uploads a theme background image; the builder stores the returned url in the theme."""
    form = form_service.get_owned_form(db, user, form_id)
    return upload_service.to_out(upload_service.save_background_image(db, form, file))


@router.get("/api/uploads/{upload_id}")
def download_upload(upload_id: str, db: Session = Depends(get_db)):
    """Ids are random and unguessable. Served as an attachment with nosniff so uploads never execute."""
    upload = db.get(Upload, upload_id)
    path = upload_service.file_path(upload) if upload else None
    if upload is None or path is None or not path.exists():
        raise HTTPException(404, "File not found")
    # Background images are shown inline by <img>/CSS; everything else is a forced download.
    is_image = upload.question_id is None and upload.mime.startswith("image/")
    return FileResponse(
        path,
        media_type=upload.mime,
        filename=upload.original_name,
        content_disposition_type="inline" if is_image else "attachment",
        headers={"X-Content-Type-Options": "nosniff"},
    )
