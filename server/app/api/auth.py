from typing import Annotated

from fastapi import APIRouter, Cookie, HTTPException, Request, Response
from sqlalchemy import select

from app.api.deps import Session
from app.config import settings
from app.models import Organization, User
from app.schemas import DemoAccountOut, DemoLoginIn, LoginIn, MeOut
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
