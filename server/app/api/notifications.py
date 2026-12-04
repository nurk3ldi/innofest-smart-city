from typing import Annotated

from fastapi import APIRouter, Query
from sqlalchemy import select, update

from app.api.deps import Session
from app.models import Notification
from app.schemas import NotificationOut, ReporterIn

router = APIRouter(prefix="/notifications", tags=["citizen"])


@router.get("", response_model=list[NotificationOut])
async def list_notifications(
    session: Session, reporter_id: Annotated[str, Query(min_length=8, max_length=64)]
) -> list[NotificationOut]:
    result = await session.scalars(
        select(Notification)
        .where(Notification.reporter_id == reporter_id)
        .order_by(Notification.created_at.desc())
        .limit(100)
    )
    return [
        NotificationOut(id=n.id, issue_id=n.issue_id, message=n.message, is_read=n.is_read, created_at=n.created_at)
        for n in result
    ]


@router.post("/read", status_code=204)
async def mark_read(body: ReporterIn, session: Session) -> None:
    await session.execute(
        update(Notification).where(Notification.reporter_id == body.reporter_id).values(is_read=True)
    )
    await session.commit()
