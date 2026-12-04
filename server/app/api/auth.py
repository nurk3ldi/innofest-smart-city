from typing import Annotated

from fastapi import APIRouter, Cookie, HTTPException, Request, Response
from sqlalchemy import func, select

from app.api.deps import Session
from app.config import settings
from app.models import Organization, StaffNotification, User, utcnow
from app.schemas import DemoAccountOut, DemoLoginIn, LoginIn, MeOut, StaffNotificationOut, StaffNotificationsOut
from app.services import auth
from app.services.issues import organization_out

router = APIRouter(prefix="/auth", tags=["auth"])


def me_out(user: User) -> MeOut:
    return MeOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        organization=organization_out(user.organization),
        is_demo=user.is_demo,
    )


@router.post("/login", response_model=MeOut)
async def login(body: LoginIn, request: Request, response: Response, session: Session) -> MeOut:
    user = await auth.authenticate(session, body.email, body.password)
    await auth.start_session(session, user, request, response)
    return me_out(user)


@router.get("/demo-accounts", response_model=list[DemoAccountOut])
async def demo_accounts(session: Session) -> list[DemoAccountOut]:
    if not settings.demo_login:
        return []
    users = await session.scalars(
        select(User).where(User.is_demo.is_(True), User.is_active.is_(True)).order_by(User.role, User.id)
    )
    return [
        DemoAccountOut(
            role=user.role,
            label=user.full_name,
            organization=organization_out(user.organization),
        )
        for user in users
    ]


@router.post("/demo", response_model=MeOut)
async def demo_login(body: DemoLoginIn, request: Request, response: Response, session: Session) -> MeOut:
    if not settings.demo_login:
        raise HTTPException(status_code=404, detail="Демо кіру өшірілген")
    query = select(User).where(User.is_demo.is_(True), User.is_active.is_(True), User.role == body.role)
    if body.role == "organization":
        if not body.organization_slug:
            raise HTTPException(status_code=422, detail="Мекемені таңдаңыз")
        query = query.join(Organization, Organization.id == User.organization_id).where(
            Organization.slug == body.organization_slug
        )
    user = await session.scalar(query.limit(1))
    if user is None:
        raise HTTPException(status_code=404, detail="Демо аккаунт табылмады")
    await auth.start_session(session, user, request, response)
    return me_out(user)


@router.post("/logout", status_code=204)
async def logout(
    response: Response, session: Session, snappo_session: Annotated[str | None, Cookie()] = None
) -> None:
    await auth.end_session(session, snappo_session, response)


@router.get("/me", response_model=MeOut)
async def me(user: auth.CurrentUser) -> MeOut:
    return me_out(user)


def staff_feed(user: User):
    if user.role == "organization":
        return (
            StaffNotification.audience == "organization",
            StaffNotification.organization_id == user.organization_id,
        )
    return (StaffNotification.audience == "moderator",)


@router.get("/notifications", response_model=StaffNotificationsOut)
async def notifications(user: auth.CurrentUser, session: Session) -> StaffNotificationsOut:
    conditions = staff_feed(user)
    read_at = user.notifications_read_at
    rows = await session.scalars(
        select(StaffNotification).where(*conditions).order_by(StaffNotification.created_at.desc()).limit(30)
    )
    unread_query = select(func.count()).select_from(StaffNotification).where(*conditions)
    if read_at is not None:
        unread_query = unread_query.where(StaffNotification.created_at > read_at)
    return StaffNotificationsOut(
        unread=await session.scalar(unread_query) or 0,
        items=[
            StaffNotificationOut(
                id=row.id,
                issue_id=row.issue_id,
                message=row.message,
                created_at=row.created_at,
                is_read=read_at is not None and row.created_at <= read_at,
            )
            for row in rows
        ],
    )


@router.post("/notifications/read", status_code=204)
async def read_notifications(user: auth.CurrentUser, session: Session) -> Response:
    user.notifications_read_at = utcnow()
    await session.commit()
    return Response(status_code=204)
