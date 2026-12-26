from fastapi import APIRouter, Depends, File, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from database import get_db
from middleware.auth import get_current_user
from models.user import User
from models.user_media import UserMedia
from schemas.user import UserMediaResponse, UserResponse
from services.cloudinary import (
    upload_profile_image,
    upload_video,
    validate_image_file,
    validate_video_file,
)

router = APIRouter(prefix="/users", tags=["users"])


@router.post("/upload-image", response_model=UserResponse)
async def upload_user_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        file_bytes = await validate_image_file(file)
    finally:
        await file.close()

    secure_url = upload_profile_image(file_bytes, current_user.id)
    current_user.profile_image = secure_url
    db.commit()
    db.refresh(current_user)
    return current_user


@router.post(
    "/upload-video",
    response_model=UserMediaResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_user_video(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        file_bytes, media_type, original_filename = await validate_video_file(file)
    finally:
        await file.close()

    secure_url = upload_video(file_bytes, current_user.id)
    media = UserMedia(
        user_id=current_user.id,
        url=secure_url,
        media_type=media_type,
        original_filename=original_filename,
    )
    db.add(media)
    db.commit()
    db.refresh(media)
    return media


@router.get("/media", response_model=list[UserMediaResponse])
def list_user_media(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return db.scalars(
        select(UserMedia)
        .where(UserMedia.user_id == current_user.id)
        .order_by(UserMedia.created_at.desc(), UserMedia.id.desc())
    ).all()
