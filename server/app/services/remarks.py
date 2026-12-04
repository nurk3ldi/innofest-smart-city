from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.catalog import CATEGORIES, STATUSES
from app.models import Issue, Organization, Remark, StaffNotification, StatusEvent, User
from app.schemas import (
    AkimatModerationOut,
    AkimatOrganizationOut,
    AkimatOverviewOut,
    AkimatSummaryOut,
    AkimatTotalsOut,
    CountOut,
    RemarkOut,
)
from app.services.issues import get_issue, get_organization, organization_out

WAITING_LIMIT = timedelta(hours=24)
WORK_LIMIT = timedelta(days=7)
WORK_STATUSES = ("assigned", "in_progress")


def remark_out(remark: Remark) -> RemarkOut:
    return RemarkOut(
        id=remark.id,
        issue_id=remark.issue_id,
        issue_title=remark.issue.title or "Шағым",
        issue_status=remark.issue.status,
        issue_status_label=STATUSES.get(remark.issue.status, remark.issue.status),
        target=remark.target,
        organization=organization_out(remark.organization),
        text=remark.text,
        status=remark.status,
        response=remark.response,
        author_name=remark.author.full_name if remark.author else "Әкімдік",
        created_at=remark.created_at,
        answered_at=remark.answered_at,
        closed_at=remark.closed_at,
    )


def overdue_condition(now: datetime):
    return ((Issue.status == "new") & (Issue.created_at < now - WAITING_LIMIT)) | (
        Issue.status.in_(WORK_STATUSES) & (Issue.created_at < now - WORK_LIMIT)
    )


def hours(seconds: float | None) -> float | None:
    return round(float(seconds) / 3600, 1) if seconds else None


async def list_remarks(
    session: AsyncSession,
    target: str | None = None,
    organization_id: int | None = None,
    status: str | None = None,
    issue_id: int | None = None,
) -> list[RemarkOut]:
    query = select(Remark)
    if target:
        query = query.where(Remark.target == target)
    if organization_id is not None:
        query = query.where(Remark.organization_id == organization_id)
    if status:
        query = query.where(Remark.status == status)
    if issue_id is not None:
        query = query.where(Remark.issue_id == issue_id)
    rows = await session.scalars(query.order_by(Remark.created_at.desc(), Remark.id.desc()).limit(300))
    return [remark_out(remark) for remark in rows]


async def get_remark(session: AsyncSession, remark_id: int) -> Remark:
    remark = await session.get(Remark, remark_id)
    if remark is None:
        raise HTTPException(status_code=404, detail="Ескерту табылмады")
    return remark


async def create_remark(session: AsyncSession, issue_id: int, target: str, text: str, author: User) -> RemarkOut:
    issue = await get_issue(session, issue_id)
    organization_id = None
    if target == "organization":
        if issue.organization_id is None:
            raise HTTPException(status_code=422, detail="Шағым әлі мекемеге жіберілмеген")
        organization_id = issue.organization_id
    remark = Remark(
        issue_id=issue.id,
        target=target,
        organization_id=organization_id,
        text=text.strip(),
        author_id=author.id,
    )
    session.add(remark)
    session.add(
        StaffNotification(
            audience=target,
            organization_id=organization_id,
            issue_id=issue.id,
            message=f"Әкімдік ескертуі: «{issue.title or 'Шағым'}»",
        )
    )
    await session.commit()
    return remark_out(await get_remark(session, remark.id))


async def answer_remark(
    session: AsyncSession, remark_id: int, text: str, target: str, organization_id: int | None = None
) -> RemarkOut:
    remark = await get_remark(session, remark_id)
    if remark.target != target or (organization_id is not None and remark.organization_id != organization_id):
        raise HTTPException(status_code=404, detail="Ескерту табылмады")
    if remark.status != "open":
        raise HTTPException(status_code=409, detail="Бұл ескертуге жауап берілген")
    remark.response = text.strip()
    remark.status = "answered"
    remark.answered_at = datetime.now(timezone.utc)
    session.add(
        StaffNotification(
            audience="akimat",
            issue_id=remark.issue_id,
            message=f"Ескертуге жауап: «{remark.issue.title or 'Шағым'}»",
        )
    )
    await session.commit()
    return remark_out(await get_remark(session, remark.id))


async def close_remark(session: AsyncSession, remark_id: int) -> RemarkOut:
    remark = await get_remark(session, remark_id)
    if remark.status == "closed":
        raise HTTPException(status_code=409, detail="Ескерту жабылған")
    remark.status = "closed"
    remark.closed_at = datetime.now(timezone.utc)
    await session.commit()
    return remark_out(await get_remark(session, remark.id))


async def count_remarks(session: AsyncSession, target: str, organization_id: int | None = None) -> int:
    query = select(func.count()).select_from(Remark).where(Remark.target == target, Remark.status == "open")
    if organization_id is not None:
        query = query.where(Remark.organization_id == organization_id)
    return await session.scalar(query) or 0


async def summary(session: AsyncSession) -> AkimatSummaryOut:
    now = datetime.now(timezone.utc)
    overdue = await session.scalar(select(func.count()).select_from(Issue).where(overdue_condition(now)))
    disputed = await session.scalar(
        select(func.count()).select_from(Issue).where(Issue.status == "assigned", Issue.citizen_feedback == "disputed")
    )
    by_status = dict((await session.execute(select(Remark.status, func.count()).group_by(Remark.status))).all())
    return AkimatSummaryOut(
        overdue=overdue or 0,
        disputed=disputed or 0,
        open_remarks=by_status.get("open", 0),
        answered_remarks=by_status.get("answered", 0),
    )


async def overview(session: AsyncSession) -> AkimatOverviewOut:
    now = datetime.now(timezone.utc)
    overdue = overdue_condition(now)
    disputed = (Issue.status == "assigned") & (Issue.citizen_feedback == "disputed")
    resolved = Issue.status == "resolved"
    resolve_seconds = func.extract("epoch", Issue.resolved_at - Issue.created_at)

    totals_row = (
        await session.execute(
            select(
                func.count(),
                func.count().filter(Issue.status.in_(("new", *WORK_STATUSES))),
                func.count().filter(resolved),
                func.count().filter(Issue.status == "rejected"),
                func.count().filter(overdue),
                func.count().filter(disputed),
                func.count().filter(Issue.warranty_of_id.is_not(None), Issue.status != "rejected"),
                func.avg(resolve_seconds).filter(resolved),
            ).select_from(Issue)
        )
    ).one()

    remark_counts = (
        await session.execute(
            select(Remark.target, Remark.organization_id, func.count())
            .where(Remark.status == "open")
            .group_by(Remark.target, Remark.organization_id)
        )
    ).all()
    open_by_organization: dict[int, int] = {}
    moderator_remarks = 0
    for target, organization_id, count in remark_counts:
        if target == "moderator":
            moderator_remarks += count
        elif organization_id is not None:
            open_by_organization[organization_id] = open_by_organization.get(organization_id, 0) + count

    organization_rows = (
        await session.execute(
            select(
                Organization.id,
                Organization.slug,
                Organization.name,
                Organization.color,
                func.count(Issue.id).filter(Issue.status == "assigned"),
                func.count(Issue.id).filter(Issue.status == "in_progress"),
                func.count(Issue.id).filter(resolved),
                func.count(Issue.id).filter(overdue),
                func.count(Issue.id).filter(disputed),
                func.count(Issue.id).filter(resolved, Issue.fix_verified.is_(False)),
                func.avg(resolve_seconds).filter(resolved),
            )
            .select_from(Organization)
            .outerjoin(Issue, Issue.organization_id == Organization.id)
            .group_by(Organization.id)
            .order_by(Organization.id)
        )
    ).all()
    organizations = [
        AkimatOrganizationOut(
            slug=slug,
            name=name,
            color=color,
            assigned=assigned,
            in_progress=in_progress,
            resolved=done,
            overdue=late,
            disputed=argued,
            not_verified=unverified,
            avg_resolution_hours=hours(average),
            open_remarks=open_by_organization.get(organization_id, 0),
        )
        for organization_id, slug, name, color, assigned, in_progress, done, late, argued, unverified, average in organization_rows
    ]
    organizations.sort(key=lambda row: (-(row.overdue + row.disputed + row.open_remarks), -(row.assigned + row.in_progress), row.name))

    first_routing = (
        select(StatusEvent.issue_id, func.min(StatusEvent.created_at).label("routed_at"))
        .where(StatusEvent.status == "assigned", StatusEvent.actor == "moderator")
        .group_by(StatusEvent.issue_id)
        .subquery()
    )
    routing = (
        await session.execute(
            select(func.count(), func.avg(func.extract("epoch", first_routing.c.routed_at - Issue.created_at)))
            .select_from(first_routing)
            .join(Issue, Issue.id == first_routing.c.issue_id)
        )
    ).one()
    moderation_row = (
        await session.execute(
            select(
                func.count().filter(Issue.status == "new"),
                func.count().filter(Issue.status == "new", Issue.created_at < now - WAITING_LIMIT),
                func.count().filter(Issue.status == "new", Issue.ai_flagged.is_(True)),
                func.count().filter(Issue.status == "rejected"),
            ).select_from(Issue)
        )
    ).one()

    by_category = dict(
        (
            await session.execute(
                select(Issue.category, func.count()).where(Issue.status != "rejected").group_by(Issue.category)
            )
        ).all()
    )

    return AkimatOverviewOut(
        totals=AkimatTotalsOut(
            total=totals_row[0],
            open=totals_row[1],
            resolved=totals_row[2],
            rejected=totals_row[3],
            overdue=totals_row[4],
            disputed=totals_row[5],
            warranty_cases=totals_row[6],
            avg_resolution_hours=hours(totals_row[7]),
            open_remarks=moderator_remarks + sum(open_by_organization.values()),
        ),
        organizations=organizations,
        moderation=AkimatModerationOut(
            waiting=moderation_row[0],
            waiting_overdue=moderation_row[1],
            flagged=moderation_row[2],
            assigned_total=routing[0],
            rejected=moderation_row[3],
            avg_assign_hours=hours(routing[1]),
            open_remarks=moderator_remarks,
        ),
        by_category=sorted(
            [
                CountOut(code=code, name=item["name"], count=by_category.get(code, 0))
                for code, item in CATEGORIES.items()
                if by_category.get(code, 0)
            ],
            key=lambda item: item.count,
            reverse=True,
        ),
    )


async def list_issues(
    session: AsyncSession,
    statuses: list[str] | None,
    organization_slug: str | None,
    overdue: bool,
    disputed: bool,
) -> list[Issue]:
    query = select(Issue)
    if statuses:
        query = query.where(Issue.status.in_(statuses))
    if organization_slug:
        organization = await get_organization(session, organization_slug)
        query = query.where(Issue.organization_id == organization.id)
    if overdue:
        query = query.where(overdue_condition(datetime.now(timezone.utc)))
    if disputed:
        query = query.where(Issue.status == "assigned", Issue.citizen_feedback == "disputed")
    return list(await session.scalars(query.order_by(Issue.created_at.desc()).limit(500)))
