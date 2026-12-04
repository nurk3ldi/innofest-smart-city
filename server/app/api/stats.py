import time
from datetime import datetime, timezone

from fastapi import APIRouter
from sqlalchemy import func, select

from app.api.deps import Session
from app.catalog import CATEGORIES, STATUSES
from app.models import Issue, Organization
from app.schemas import CountOut, DigestOut, StatsOut
from app.services import ai
from app.services import issues as service

router = APIRouter(prefix="/stats", tags=["stats"])

DIGEST_TTL_SECONDS = 300
_digest_cache: dict[str, tuple[float, DigestOut]] = {}


async def collect_stats(session: Session) -> StatsOut:
    by_status = dict((await session.execute(select(Issue.status, func.count()).group_by(Issue.status))).all())
    by_category = dict(
        (await session.execute(select(Issue.category, func.count()).where(Issue.status != "rejected").group_by(Issue.category))).all()
    )
    by_org_rows = (
        await session.execute(
            select(Organization.slug, Organization.name, func.count(Issue.id))
            .join(Issue, Issue.organization_id == Organization.id)
            .where(Issue.status.in_(["assigned", "in_progress", "resolved"]))
            .group_by(Organization.slug, Organization.name)
            .order_by(func.count(Issue.id).desc())
        )
    ).all()
    flagged = await session.scalar(select(func.count()).where(Issue.ai_flagged.is_(True), Issue.status == "new"))
    avg_seconds = await session.scalar(
        select(func.avg(func.extract("epoch", Issue.resolved_at - Issue.created_at))).where(Issue.status == "resolved")
    )
    open_issues = await service.list_issues(session, statuses=list(service.OPEN_STATUSES))
    top = sorted(open_issues, key=service.priority, reverse=True)[:5]

    return StatsOut(
        total=sum(by_status.values()),
        open=sum(by_status.get(status, 0) for status in service.OPEN_STATUSES),
        resolved=by_status.get("resolved", 0),
        rejected=by_status.get("rejected", 0),
        flagged=flagged or 0,
        avg_resolution_hours=round(float(avg_seconds) / 3600, 1) if avg_seconds else None,
        by_status=[CountOut(code=code, name=name, count=by_status.get(code, 0)) for code, name in STATUSES.items()],
        by_category=sorted(
            [CountOut(code=code, name=item["name"], count=by_category.get(code, 0)) for code, item in CATEGORIES.items()],
            key=lambda item: item.count,
            reverse=True,
        ),
        by_organization=[CountOut(code=slug, name=name, count=count) for slug, name, count in by_org_rows],
        top_issues=[service.issue_out(issue) for issue in top],
    )


@router.get("", response_model=StatsOut)
async def stats(session: Session) -> StatsOut:
    return await collect_stats(session)


@router.get("/digest", response_model=DigestOut)
async def digest(session: Session, refresh: bool = False) -> DigestOut:
    cached = _digest_cache.get("digest")
    if cached and not refresh and time.monotonic() - cached[0] < DIGEST_TTL_SECONDS:
        return cached[1]

    data = await collect_stats(session)
    lines = [
        f"Барлық шағым: {data.total}, ашық: {data.open}, шешілген: {data.resolved}, қабылданбаған: {data.rejected}",
        f"Орташа шешілу уақыты (сағат): {data.avg_resolution_hours if data.avg_resolution_hours is not None else 'дерек жоқ'}",
        "Санаттар бойынша: " + ", ".join(f"{c.name} — {c.count}" for c in data.by_category if c.count),
        "Мекемелер бойынша: " + ", ".join(f"{o.name} — {o.count}" for o in data.by_organization),
        "Ең басым ашық мәселелер: "
        + "; ".join(
            f"{i.title} ({i.category_label}, қауіп: {i.severity_label}, шағым: {i.reports_count + i.confirmations_count})"
            for i in data.top_issues
        ),
    ]
    result = await ai.write_digest("\n".join(lines))
    output = DigestOut(
        available=result is not None,
        text=result.text if result else "ЖИ шолуы қазір қолжетімсіз.",
        top_actions=result.top_actions if result else [],
        generated_at=datetime.now(timezone.utc),
    )
    if result is not None:
        _digest_cache["digest"] = (time.monotonic(), output)
    return output
