from typing import Annotated

from fastapi import APIRouter, Cookie, File, Header, HTTPException, Request, Response, UploadFile
from sqlalchemy import delete, func, select

from app import audit
from app.api.deps import Session
from app.config import settings
from app.models import Media, Organization, StaffNotification, User, utcnow
from app.schemas import (
    CitizenAuthOut,
    CitizenLoginIn,
    CitizenRegisterIn,
    DemoAccountOut,
    DemoLoginIn,
    LoginIn,
    MeOut,
    PasswordForgotIn,
    PasswordResetIn,
    StaffNotificationOut,
    StaffNotificationsOut,
)
from app.services import auth
from app.services.issues import media_url, organization_out
from app.services.media import save_avatar

router = APIRouter(prefix="/auth", tags=["auth"])


def me_out(user: User) -> MeOut:
    return MeOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        organization=organization_out(user.organization),
        is_demo=user.is_demo,
        avatar_url=media_url(user.avatar_id),
        reporter_id=user.reporter_id,
    )


@router.post("/login", response_model=MeOut)
async def login(body: LoginIn, request: Request, response: Response, session: Session) -> MeOut:
    try:
        user = await auth.authenticate(session, body.email, body.password)
    except HTTPException as error:
        if error.status_code == 401:
            await audit.record(None, "Сәтсіз кіру әрекеті", detail=body.email.strip().lower()[:254], role="guest")
        raise
    if user.role == "citizen":
        raise HTTPException(status_code=403, detail="Бұл тұрғын аккаунты. Қолданбадан кіріңіз")
    await auth.start_session(session, user, request, response)
    await audit.record(user, "Жүйеге кірді")
    return me_out(user)


@router.post("/password/forgot", status_code=202)
async def password_forgot(body: PasswordForgotIn, session: Session) -> dict:
    await auth.request_reset(session, body.email)
    return {"detail": "Бұл email тіркелген болса, оған 6 таңбалы код жіберілді"}


@router.post("/password/reset", status_code=204)
async def password_reset(body: PasswordResetIn, session: Session) -> Response:
    await auth.reset_password(session, body.email, body.code, body.password)
    await audit.record(None, "Құпиясөз пошта арқылы қалпына келтірілді", detail=body.email.strip().lower()[:254], role="guest")
    return Response(status_code=204)


@router.post("/citizen/register", response_model=CitizenAuthOut, status_code=201)
async def citizen_register(
    body: CitizenRegisterIn, request: Request, response: Response, session: Session
) -> CitizenAuthOut:
    user = await auth.register_citizen(session, body.full_name, body.email, body.password, body.reporter_id)
    merged = await auth.merge_reporter(session, body.reporter_id, user.reporter_id)
    token = await auth.start_session(session, user, request, response)
    return CitizenAuthOut(token=token, user=me_out(user), merged=merged)


@router.post("/citizen/login", response_model=CitizenAuthOut)
async def citizen_login(body: CitizenLoginIn, request: Request, response: Response, session: Session) -> CitizenAuthOut:
    user = await auth.citizen_login(session, body.email, body.password)
    merged = await auth.merge_reporter(session, body.reporter_id, user.reporter_id)
    token = await auth.start_session(session, user, request, response)
    return CitizenAuthOut(token=token, user=me_out(user), merged=merged)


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
    await audit.record(user, "Демо ретінде кірді")
    await auth.start_session(session, user, request, response)
    return me_out(user)


@router.post("/logout", status_code=204)
async def logout(
    response: Response,
    session: Session,
    snappo_session: Annotated[str | None, Cookie()] = None,
    authorization: Annotated[str | None, Header()] = None,
) -> None:
    await auth.end_session(session, auth.bearer(authorization) or snappo_session, response)


@router.get("/me", response_model=MeOut)
async def me(user: auth.CurrentUser) -> MeOut:
    return me_out(user)


@router.put("/avatar", response_model=MeOut)
async def upload_avatar(user: auth.CurrentUser, session: Session, photo: UploadFile = File(...)) -> MeOut:
    previous = user.avatar_id
    media = await save_avatar(session, photo)
    user.avatar_id = media.id
    await session.flush()
    if previous:
        await session.execute(delete(Media).where(Media.id == previous))
    await session.commit()
    return me_out(user)


@router.delete("/avatar", response_model=MeOut)
async def remove_avatar(user: auth.CurrentUser, session: Session) -> MeOut:
    previous = user.avatar_id
    user.avatar_id = None
    await session.flush()
    if previous:
        await session.execute(delete(Media).where(Media.id == previous))
    await session.commit()
    return me_out(user)


def staff_feed(user: User):
    if user.role == "organization":
        return (
            StaffNotification.audience == "organization",
            StaffNotification.organization_id == user.organization_id,
        )
    if user.role == "akimat":
        return (StaffNotification.audience == "akimat",)
    return (StaffNotification.audience == "moderator",)


@router.get("/notifications", response_model=StaffNotificationsOut)
async def notifications(user: auth.CurrentUser, session: Session) -> StaffNotificationsOut:
    if user.role == "citizen":
        return StaffNotificationsOut(unread=0, items=[])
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
