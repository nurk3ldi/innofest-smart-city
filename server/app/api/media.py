from fastapi import APIRouter, HTTPException, Response
from sqlalchemy import select

from app.api.deps import Session
from app.models import Media

router = APIRouter(tags=["media"])


@router.get("/media/{media_id}")
async def get_media(media_id: str, session: Session) -> Response:
    row = (await session.execute(select(Media.content_type, Media.data).where(Media.id == media_id))).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Файл табылмады")
    return Response(
        content=row.data,
        media_type=row.content_type,
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )
