import io

from fastapi import HTTPException, UploadFile
from PIL import Image, ImageOps
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models import Media

MAX_SIDE = 1600
VIDEO_TYPES = {"video/mp4", "video/quicktime", "video/webm", "video/3gpp"}


def normalize_image(raw: bytes) -> bytes:
    try:
        image = Image.open(io.BytesIO(raw))
        image = ImageOps.exif_transpose(image)
    except Exception as error:
        raise HTTPException(status_code=422, detail="Сурет форматы танылмады") from error
    image = image.convert("RGB")
    image.thumbnail((MAX_SIDE, MAX_SIDE))
    output = io.BytesIO()
    image.save(output, format="JPEG", quality=85, optimize=True)
    return output.getvalue()


AI_MAX_SIDE = 1024


def ai_image(data: bytes) -> bytes:
    image = Image.open(io.BytesIO(data))
    if max(image.size) <= AI_MAX_SIDE:
        return data
    image.thumbnail((AI_MAX_SIDE, AI_MAX_SIDE))
    output = io.BytesIO()
    image.convert("RGB").save(output, format="JPEG", quality=80)
    return output.getvalue()


def is_video(upload: UploadFile) -> bool:
    return (upload.content_type or "").lower().startswith("video/")


async def save_photo(session: AsyncSession, upload: UploadFile) -> Media:
    raw = await upload.read()
    if not raw:
        raise HTTPException(status_code=422, detail="Сурет бос")
    if len(raw) > settings.max_photo_bytes:
        raise HTTPException(status_code=413, detail="Сурет тым үлкен")
    data = normalize_image(raw)
    media = Media(kind="photo", content_type="image/jpeg", size=len(data), data=data)
    session.add(media)
    await session.flush()
    return media


async def save_video(session: AsyncSession, upload: UploadFile) -> Media:
    content_type = (upload.content_type or "").lower()
    if content_type not in VIDEO_TYPES:
        raise HTTPException(status_code=422, detail="Видео форматы қолдау көрсетілмейді")
    raw = await upload.read()
    if not raw:
        raise HTTPException(status_code=422, detail="Видео бос")
    if len(raw) > settings.max_video_bytes:
        raise HTTPException(status_code=413, detail="Видео 20 МБ-тан аспауы керек")
    media = Media(kind="video", content_type=content_type, size=len(raw), data=raw)
    session.add(media)
    await session.flush()
    return media


AVATAR_SIDE = 512


async def save_avatar(session: AsyncSession, upload: UploadFile) -> Media:
    raw = await upload.read()
    if not raw:
        raise HTTPException(status_code=422, detail="Сурет бос")
    if len(raw) > settings.max_photo_bytes:
        raise HTTPException(status_code=413, detail="Сурет тым үлкен")
    try:
        image = ImageOps.exif_transpose(Image.open(io.BytesIO(raw)))
    except Exception as error:
        raise HTTPException(status_code=422, detail="Сурет форматы танылмады") from error
    image = ImageOps.fit(image.convert("RGB"), (AVATAR_SIDE, AVATAR_SIDE))
    output = io.BytesIO()
    image.save(output, format="JPEG", quality=88, optimize=True)
    data = output.getvalue()
    media = Media(kind="photo", content_type="image/jpeg", size=len(data), data=data)
    session.add(media)
    await session.flush()
    return media
