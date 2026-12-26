import logging
from pathlib import Path
from uuid import uuid4

import cloudinary
import cloudinary.uploader
from fastapi import HTTPException, UploadFile, status

from config import settings

logger = logging.getLogger(__name__)

MAX_IMAGE_BYTES = 2 * 1024 * 1024  # 2 MB
UPLOAD_FOLDER = "auth-portal/avatars"

MAX_VIDEO_BYTES = 10 * 1024 * 1024  # 10 MB
VIDEO_UPLOAD_FOLDER = "auth-portal/videos"

ALLOWED_CONTENT_TYPES = {
    "image/jpeg": "jpeg",
    "image/png": "png",
    "image/webp": "webp",
}

ALLOWED_EXTENSIONS = {
    ".jpg": "jpeg",
    ".jpeg": "jpeg",
    ".png": "png",
    ".webp": "webp",
}

ALLOWED_VIDEO_CONTENT_TYPES = {
    "video/mp4": "mp4",
    "video/webm": "webm",
}

ALLOWED_VIDEO_EXTENSIONS = {
    ".mp4": "mp4",
    ".webm": "webm",
}

PLACEHOLDER_PREFIX = "YOUR_"


def _detect_image_format(data: bytes) -> str | None:
    if data.startswith(b"\xff\xd8\xff"):
        return "jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


def _detect_video_format(data: bytes) -> str | None:
    if len(data) >= 12 and data[4:8] == b"ftyp" and data[8:12] != b"qt  ":
        return "mp4"
    if data.startswith(b"\x1a\x45\xdf\xa3"):
        return "webm"
    return None


def _ensure_cloudinary_configured() -> None:
    values = (
        settings.cloudinary_cloud_name,
        settings.cloudinary_api_key,
        settings.cloudinary_api_secret,
    )
    if any(not val or val.startswith(PLACEHOLDER_PREFIX) for val in values):
        logger.error("Cloudinary environment variables are missing or placeholders.")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Image upload service is not configured on the server.",
        )

    cloudinary.config(
        cloud_name=settings.cloudinary_cloud_name,
        api_key=settings.cloudinary_api_key,
        api_secret=settings.cloudinary_api_secret,
        secure=True,
    )


async def validate_image_file(file: UploadFile) -> bytes:
    content_type = (file.content_type or "").lower()
    expected_from_mime = ALLOWED_CONTENT_TYPES.get(content_type)
    if expected_from_mime is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPG, PNG, and WEBP images are allowed.",
        )

    ext = Path(file.filename or "").suffix.lower()
    expected_from_ext = ALLOWED_EXTENSIONS.get(ext)
    if expected_from_ext is None or expected_from_ext != expected_from_mime:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File extension must match JPG, PNG, or WEBP format.",
        )

    data = await file.read(MAX_IMAGE_BYTES + 1)
    if not data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="Image size must be 2 MB or smaller.",
        )

    detected_format = _detect_image_format(data)
    if detected_format != expected_from_mime:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File content does not match a valid JPG, PNG, or WEBP image.",
        )

    return data


def upload_profile_image(file_bytes: bytes, user_id: int) -> str:
    _ensure_cloudinary_configured()

    try:
        result = cloudinary.uploader.upload(
            file_bytes,
            folder=UPLOAD_FOLDER,
            public_id=f"user_{user_id}",
            overwrite=True,
            resource_type="image",
            allowed_formats=["jpg", "jpeg", "png", "webp"],
        )
    except Exception as exc:
        logger.error("Cloudinary upload failed (%s).", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to upload image. Please try again later.",
        )

    secure_url = result.get("secure_url")
    if not secure_url:
        logger.error("Cloudinary response did not include secure_url.")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to upload image. Please try again later.",
        )

    return secure_url


async def validate_video_file(file: UploadFile) -> tuple[bytes, str, str]:
    content_type = (file.content_type or "").lower()
    expected_from_mime = ALLOWED_VIDEO_CONTENT_TYPES.get(content_type)
    if expected_from_mime is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only MP4 and WEBM videos are allowed.",
        )

    safe_name = Path(file.filename or "").name[:255]
    ext = Path(safe_name).suffix.lower()
    expected_from_ext = ALLOWED_VIDEO_EXTENSIONS.get(ext)
    if expected_from_ext is None or expected_from_ext != expected_from_mime:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File extension must match MP4 or WEBM format.",
        )

    data = await file.read(MAX_VIDEO_BYTES + 1)
    if not data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    if len(data) > MAX_VIDEO_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="Video size must be 10 MB or smaller.",
        )

    detected_format = _detect_video_format(data)
    if detected_format != expected_from_mime:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File content does not match a valid MP4 or WEBM video.",
        )

    return data, f"video/{detected_format}", safe_name


def upload_video(file_bytes: bytes, user_id: int) -> str:
    _ensure_cloudinary_configured()

    try:
        result = cloudinary.uploader.upload(
            file_bytes,
            folder=VIDEO_UPLOAD_FOLDER,
            public_id=f"user_{user_id}_{uuid4().hex[:12]}",
            resource_type="video",
            allowed_formats=["mp4", "webm"],
        )
    except Exception as exc:
        logger.error("Cloudinary video upload failed (%s).", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to upload video. Please try again later.",
        )

    secure_url = result.get("secure_url")
    if not secure_url:
        logger.error("Cloudinary video response did not include secure_url.")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to upload video. Please try again later.",
        )

    return secure_url
