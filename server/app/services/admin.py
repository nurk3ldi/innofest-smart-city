from fastapi import HTTPException
from sqlalchemy import case, delete, func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.catalog import CATEGORIES, ORGANIZATIONS, ROUTES
from app.db import SessionLocal
from app.models import AuditLog, CategoryRoute, Issue, Media, Organization, RepairReport, User, UserSession
from app.schemas import (
    AdminOrganizationIn,
    AdminOrganizationOut,
    AdminOrganizationPatch,
    AdminUserIn,
    AdminUserOut,
    AdminUserPatch,
    AuditOut,
    CategoryOut,
)
from app.services.auth import hash_password
from app.services.issues import get_organization, organization_out

ROLE_ORDER = case(
    {"admin": 0, "akimat": 1, "moderator": 2, "organization": 3},
    value=User.role,
    else_=4,
)
OPEN_STATUSES = ("new", "assigned", "in_progress")


def user_out(user: User) -> AdminUserOut:
    return AdminUserOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        organization=organization_out(user.organization),
        is_active=user.is_active,
        is_demo=user.is_demo,
        created_at=user.created_at,
        last_login_at=user.last_login_at,
    )


async def list_users(session: AsyncSession) -> list[AdminUserOut]:
    users = await session.scalars(select(User).where(User.role != "citizen").order_by(ROLE_ORDER, User.organization_id, User.id))
    return [user_out(user) for user in users]


async def get_user(session: AsyncSession, user_id: int) -> User:
    user = await session.get(User, user_id)
    if user is None or user.role == "citizen":
        raise HTTPException(status_code=404, detail="Қызметкер табылмады")
    return user


async def organization_for(session: AsyncSession, role: str, slug: str | None) -> int | None:
    if role != "organization":
        return None
    if not slug:
        raise HTTPException(status_code=422, detail="Мекемені таңдаңыз")
    return (await get_organization(session, slug)).id


async def end_sessions(session: AsyncSession, user_id: int) -> None:
    await session.execute(delete(UserSession).where(UserSession.user_id == user_id))


async def reload_user(session: AsyncSession, user_id: int) -> AdminUserOut:
    session.expire_all()
    return user_out(await get_user(session, user_id))


async def create_user(session: AsyncSession, body: AdminUserIn) -> AdminUserOut:
    email = body.email.strip().lower()
    if await session.scalar(select(User.id).where(User.email == email)):
        raise HTTPException(status_code=409, detail="Бұл email тіркелген")
    user = User(
        email=email,
        full_name=body.full_name.strip(),
        role=body.role,
        organization_id=await organization_for(session, body.role, body.organization_slug),
        password_hash=hash_password(body.password),
    )
    session.add(user)
    await session.commit()
    return await reload_user(session, user.id)


async def update_user(session: AsyncSession, user_id: int, body: AdminUserPatch, actor: User) -> AdminUserOut:
    user = await get_user(session, user_id)
    data = body.model_dump(exclude_unset=True)
    if user.is_demo:
        current_slug = user.organization.slug if user.organization else None
        role_changed = data.get("role") not in (None, user.role)
        organization_changed = user.role == "organization" and data.get("organization_slug") not in (None, current_slug)
        if role_changed or organization_changed or data.get("is_active") is False:
            raise HTTPException(status_code=409, detail="Демо аккаунттың рөлін, мекемесін және күйін өзгертуге болмайды")
    if user.id == actor.id and (data.get("is_active") is False or data.get("role") not in (None, "admin")):
        raise HTTPException(status_code=409, detail="Өз аккаунтыңызды бұғаттауға не рөлін өзгертуге болмайды")
    if data.get("full_name"):
        user.full_name = data["full_name"].strip()
    if "role" in data or "organization_slug" in data:
        role = data.get("role") or user.role
        slug = data.get("organization_slug") or (user.organization.slug if user.organization else None)
        user.role = role
        user.organization_id = await organization_for(session, role, slug)
    if data.get("is_active") is not None:
        user.is_active = data["is_active"]
        if not user.is_active:
            await end_sessions(session, user.id)
    await session.commit()
    return await reload_user(session, user.id)


async def set_password(session: AsyncSession, user_id: int, password: str) -> None:
    user = await get_user(session, user_id)
    user.password_hash = hash_password(password)
    await end_sessions(session, user.id)
    await session.commit()


def routed_categories(slug: str) -> list[str]:
    return [code for code in CATEGORIES if ROUTES.get(code) == slug]


async def list_organizations(session: AsyncSession) -> list[AdminOrganizationOut]:
    users = dict(
        (
            await session.execute(
                select(User.organization_id, func.count()).where(User.organization_id.is_not(None)).group_by(User.organization_id)
            )
        ).all()
    )
    open_issues = dict(
        (
            await session.execute(
                select(Issue.organization_id, func.count())
                .where(Issue.organization_id.is_not(None), Issue.status.in_(OPEN_STATUSES))
                .group_by(Issue.organization_id)
            )
        ).all()
    )
    organizations = await session.scalars(select(Organization).order_by(Organization.id))
    return [
        AdminOrganizationOut(
            id=org.id,
            slug=org.slug,
            name=org.name,
            description=org.description,
            color=org.color,
            users=users.get(org.id, 0),
            open_issues=open_issues.get(org.id, 0),
            categories=routed_categories(org.slug),
        )
        for org in organizations
    ]


async def organization_row(session: AsyncSession, slug: str) -> AdminOrganizationOut:
    return next(item for item in await list_organizations(session) if item.slug == slug)


async def create_organization(session: AsyncSession, body: AdminOrganizationIn) -> AdminOrganizationOut:
    if await session.scalar(select(Organization.id).where(Organization.slug == body.slug)):
        raise HTTPException(status_code=409, detail="Мұндай код бар")
    session.add(
        Organization(slug=body.slug, name=body.name.strip(), description=body.description.strip(), color=body.color.lower())
    )
    await session.commit()
    return await organization_row(session, body.slug)


async def update_organization(session: AsyncSession, slug: str, body: AdminOrganizationPatch) -> AdminOrganizationOut:
    organization = await get_organization(session, slug)
    data = body.model_dump(exclude_unset=True)
    if data.get("name"):
        organization.name = data["name"].strip()
    if data.get("description") is not None:
        organization.description = data["description"].strip()
    if data.get("color"):
        organization.color = data["color"].lower()
    await session.commit()
    return await organization_row(session, slug)


def categories_out() -> list[CategoryOut]:
    return [CategoryOut(code=code, name=item["name"], organization_slug=ROUTES[code]) for code, item in CATEGORIES.items()]


async def set_route(session: AsyncSession, code: str, slug: str) -> CategoryOut:
    if code not in CATEGORIES:
        raise HTTPException(status_code=404, detail="Санат табылмады")
    await get_organization(session, slug)
    row = await session.get(CategoryRoute, code)
    if row is None:
        session.add(CategoryRoute(code=code, organization_slug=slug))
    else:
        row.organization_slug = slug
    await session.commit()
    ROUTES[code] = slug
    return CategoryOut(code=code, name=CATEGORIES[code]["name"], organization_slug=slug)


async def load_routes() -> None:
    async with SessionLocal() as session:
        slugs = set(await session.scalars(select(Organization.slug)))
        for row in await session.scalars(select(CategoryRoute)):
            if row.code in CATEGORIES and row.organization_slug in slugs:
                ROUTES[row.code] = row.organization_slug


async def list_audit(
    session: AsyncSession, role: str | None, query: str | None, before_id: int | None, limit: int
) -> list[AuditOut]:
    statement = select(AuditLog)
    if role:
        statement = statement.where(AuditLog.actor_role == role)
    if query and query.strip():
        needle = f"%{query.strip()}%"
        statement = statement.where(
            or_(AuditLog.actor_name.ilike(needle), AuditLog.action.ilike(needle), AuditLog.detail.ilike(needle))
        )
    if before_id:
        statement = statement.where(AuditLog.id < before_id)
    rows = await session.scalars(statement.order_by(AuditLog.id.desc()).limit(limit))
    return [
        AuditOut(
            id=row.id,
            created_at=row.created_at,
            actor_name=row.actor_name,
            actor_role=row.actor_role,
            action=row.action,
            issue_id=row.issue_id,
            detail=row.detail,
        )
        for row in rows
    ]


async def reset_demo(session: AsyncSession) -> int:
    from app.seed import REQUISITES, apply_requisites, seed

    await session.execute(delete(RepairReport))
    await session.execute(delete(Issue))
    avatars = select(User.avatar_id).where(User.avatar_id.is_not(None))
    await session.execute(delete(Media).where(Media.id.not_in(avatars)))
    await session.execute(delete(CategoryRoute))
    await session.execute(update(User).where(User.is_demo.is_(True)).values(notifications_read_at=None))
    catalog = {item["slug"]: item for item in ORGANIZATIONS}
    for organization in await session.scalars(select(Organization).where(Organization.slug.in_(catalog))):
        item = catalog[organization.slug]
        organization.name, organization.description, organization.color = item["name"], item["description"], item["color"]
        if organization.slug in REQUISITES:
            apply_requisites(organization)
    await session.commit()
    ROUTES.clear()
    ROUTES.update({code: item["organization"] for code, item in CATEGORIES.items()})
    await seed(with_demo_issues=True)
    return await session.scalar(select(func.count()).select_from(Issue)) or 0
