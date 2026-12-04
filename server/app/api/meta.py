from fastapi import APIRouter
from sqlalchemy import select

from app.api.deps import Session
from app.catalog import CATEGORIES, SEVERITIES, STATUSES, route_of
from app.models import Organization
from app.schemas import CategoryOut, LabelOut, MetaOut, OrganizationOut
from app.services.issues import organization_out

router = APIRouter(tags=["meta"])


@router.get("/meta", response_model=MetaOut)
async def meta(session: Session) -> MetaOut:
    organizations = await session.scalars(select(Organization).order_by(Organization.id))
    return MetaOut(
        categories=[
            CategoryOut(code=code, name=item["name"], organization_slug=route_of(code))
            for code, item in CATEGORIES.items()
        ],
        severities=[LabelOut(code=code, name=name) for code, name in SEVERITIES.items()],
        statuses=[LabelOut(code=code, name=name) for code, name in STATUSES.items()],
        organizations=[organization_out(org) for org in organizations],
    )


@router.get("/organizations", response_model=list[OrganizationOut])
async def organizations(session: Session) -> list[OrganizationOut]:
    result = await session.scalars(select(Organization).order_by(Organization.id))
    return [organization_out(org) for org in result]
