import asyncio
import time
from collections.abc import Awaitable, Callable
from datetime import datetime, timezone

from fastapi import APIRouter
from sqlalchemy import func, select

from app.api.deps import Session
from app.catalog import CATEGORIES, STATUSES
from app.models import Issue, Organization
from app.schemas import CityBriefOut, ContractorOut, CountOut, DigestOut, StatsOut
from app.services import ai
from app.services import issues as service

router = APIRouter(prefix="/stats", tags=["stats"])

AI_RETRY_SECONDS = 120


class AiCache[T]:
    def __init__(self, interval: float) -> None:
        self.interval = interval
        self.value: T | None = None
        self.key: str | None = None
        self.at = 0.0
        self.failed_at = -AI_RETRY_SECONDS
        self.lock = asyncio.Lock()

    def fresh(self, key: str) -> bool:
        if self.value is None:
            return False
        return self.key == key or time.monotonic() - self.at < self.interval

    async def get(self, key: str, produce: Callable[[], Awaitable[T | None]]) -> T | None:
        if self.fresh(key):
            return self.value
        async with self.lock:
            if self.fresh(key):
                return self.value
            if time.monotonic() - self.failed_at < AI_RETRY_SECONDS:
                return self.value
            result = await produce()
            if result is None:
                self.failed_at = time.monotonic()
                return self.value
            self.value, self.key, self.at = result, key, time.monotonic()
            return result


_digest_cache: AiCache[DigestOut] = AiCache(15 * 60)
_brief_cache: AiCache[CityBriefOut] = AiCache(2 * 60 * 60)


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


BRIEF_MAX_CHARS = 100


def shorten(text: str) -> str:
    text = " ".join(text.split())
    if len(text) <= BRIEF_MAX_CHARS:
        return text
    cut = text[:BRIEF_MAX_CHARS].rsplit(" ", 1)[0].rstrip(" ,;:—-")
    return f"{cut}…"


def stats_lines(data: StatsOut) -> str:
    return "\n".join(
        [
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
    )


@router.get("/digest", response_model=DigestOut)
async def digest(session: Session) -> DigestOut:
    text = stats_lines(await collect_stats(session))

    async def produce() -> DigestOut | None:
        result = await ai.write_digest(text)
        if result is None:
            return None
        return DigestOut(available=True, text=result.text, top_actions=result.top_actions, generated_at=datetime.now(timezone.utc))

    cached = await _digest_cache.get(text, produce)
    return cached or DigestOut(available=False, text="ЖИ шолуы қазір қолжетімсіз.", top_actions=[], generated_at=datetime.now(timezone.utc))


@router.get("/city", response_model=CityBriefOut)
async def city(session: Session) -> CityBriefOut:
    data = await collect_stats(session)
    text = stats_lines(data)

    async def produce() -> CityBriefOut | None:
        result = await ai.write_city_brief(text)
        if result is None:
            return None
        return CityBriefOut(
            available=True,
            text=shorten(result.text),
            open=data.open,
            resolved=data.resolved,
            avg_resolution_hours=data.avg_resolution_hours,
            generated_at=datetime.now(timezone.utc),
        )

    cached = await _brief_cache.get(text, produce)
    return CityBriefOut(
        available=cached is not None,
        text=cached.text if cached else "",
        open=data.open,
        resolved=data.resolved,
        avg_resolution_hours=data.avg_resolution_hours,
        generated_at=cached.generated_at if cached else None,
    )


@router.get("/contractors", response_model=list[ContractorOut])
async def contractors(session: Session) -> list[ContractorOut]:
    now = datetime.now(timezone.utc)
    fixed = (
        await session.execute(
            select(Issue.contractor, func.count(), func.count().filter(Issue.warranty_until > now))
            .where(Issue.contractor.is_not(None), Issue.resolved_at.is_not(None))
            .group_by(Issue.contractor)
        )
    ).all()
    previous = Issue.__table__.alias("previous")
    returned = dict(
        (
            await session.execute(
                select(previous.c.contractor, func.count())
                .select_from(Issue.__table__.join(previous, Issue.__table__.c.warranty_of_id == previous.c.id))
                .where(Issue.__table__.c.status != "rejected", previous.c.contractor.is_not(None))
                .group_by(previous.c.contractor)
            )
        ).all()
    )
    rows = [
        ContractorOut(
            contractor=name,
            fixed=count,
            returned=returned.get(name, 0),
            return_rate=round(returned.get(name, 0) / count, 3) if count else 0.0,
            active_warranties=active,
        )
        for name, count, active in fixed
    ]
    return sorted(rows, key=lambda row: (-row.return_rate, -row.returned, row.contractor))
