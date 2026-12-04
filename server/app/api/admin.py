from typing import Annotated

from fastapi import APIRouter, Depends, Query, Request, Response

from app.api.deps import Session
from app.models import User
from app.schemas import (
    AdminOrganizationIn,
    AdminOrganizationOut,
    AdminOrganizationPatch,
    AdminUserIn,
    AdminUserOut,
    AdminUserPatch,
    AuditOut,
    CategoryOut,
    CategoryRouteIn,
    PasswordIn,
    ResetOut,
)
from app.services import admin
from app.services.auth import require_admin

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])

Admin = Annotated[User, Depends(require_admin)]


@router.get("/users", response_model=list[AdminUserOut])
async def users(session: Session) -> list[AdminUserOut]:
    return await admin.list_users(session)


@router.post("/users", response_model=AdminUserOut)
async def create_user(body: AdminUserIn, request: Request, session: Session) -> AdminUserOut:
    created = await admin.create_user(session, body)
    request.state.audit_detail = f"{created.full_name} · {created.email} · {created.role}"
    return created


@router.patch("/users/{user_id}", response_model=AdminUserOut)
async def update_user(user_id: int, body: AdminUserPatch, request: Request, session: Session, actor: Admin) -> AdminUserOut:
    updated = await admin.update_user(session, user_id, body, actor)
    role_label = {"admin": "әкімші", "akimat": "әкімдік", "moderator": "бақылаушы", "organization": "мекеме"}
    status = "белсенді" if updated.is_active else "бұғатталды"
    organization = f" ({updated.organization.name})" if updated.organization else ""
    request.state.audit_detail = f"{updated.full_name} · {updated.email} · {role_label.get(updated.role, updated.role)}{organization} · {status}"
    return updated


@router.post("/users/{user_id}/password", status_code=204)
async def set_password(user_id: int, body: PasswordIn, request: Request, session: Session) -> Response:
    await admin.set_password(session, user_id, body.password)
    request.state.audit_detail = f"Қызметкер № {user_id}"
    return Response(status_code=204)


@router.get("/organizations", response_model=list[AdminOrganizationOut])
async def organizations(session: Session) -> list[AdminOrganizationOut]:
    return await admin.list_organizations(session)


@router.post("/organizations", response_model=AdminOrganizationOut)
async def create_organization(body: AdminOrganizationIn, request: Request, session: Session) -> AdminOrganizationOut:
    created = await admin.create_organization(session, body)
    request.state.audit_detail = f"{created.name} ({created.slug})"
    return created


@router.patch("/organizations/{slug}", response_model=AdminOrganizationOut)
async def update_organization(
    slug: str, body: AdminOrganizationPatch, request: Request, session: Session
) -> AdminOrganizationOut:
    updated = await admin.update_organization(session, slug, body)
    request.state.audit_detail = f"{updated.name} ({updated.slug})"
    return updated


@router.get("/categories", response_model=list[CategoryOut])
async def categories() -> list[CategoryOut]:
    return admin.categories_out()


@router.put("/categories/{code}", response_model=CategoryOut)
async def set_route(code: str, body: CategoryRouteIn, request: Request, session: Session) -> CategoryOut:
    route = await admin.set_route(session, code, body.organization_slug)
    request.state.audit_detail = f"{route.name} → {route.organization_slug}"
    return route


@router.get("/audit", response_model=list[AuditOut])
async def audit_log(
    session: Session,
    role: Annotated[str | None, Query(pattern=r"^(admin|akimat|moderator|organization|citizen|guest)$")] = None,
    q: Annotated[str | None, Query(max_length=100)] = None,
    before_id: int | None = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 100,
) -> list[AuditOut]:
    return await admin.list_audit(session, role, q, before_id, limit)


@router.post("/demo/reset", response_model=ResetOut)
async def reset_demo(request: Request, session: Session) -> ResetOut:
    issues = await admin.reset_demo(session)
    request.state.audit_detail = f"{issues} демо шағым қайта жасалды"
    return ResetOut(issues=issues)
