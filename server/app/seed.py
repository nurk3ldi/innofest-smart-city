import asyncio
import random
from pathlib import Path
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select

from app.catalog import CATEGORIES, ORGANIZATIONS
from app.db import SessionLocal, create_tables
from app.models import Confirmation, Issue, Media, Organization, Report, StatusEvent

CENTER = (44.8528, 65.5089)
DEMO_MEDIA = Path(__file__).parent / "demo_media"
PHOTO_DEMO_REPORTER = "demo-photo-pothole"

TEMPLATES = {
    "road": [
        ("Жолдағы терең шұңқыр", "Көлік жүретін бөлікте үлкен шұңқыр пайда болған, көліктер айналып өтеді.", "high"),
        ("Тротуар плиталары бұзылған", "Жаяу жүргінші жолындағы плиталар көтеріліп, сынып қалған.", "medium"),
        ("Жол жиегі опырылған", "Жол жиегіндегі бордюр опырылып, асфальт шөгіп кеткен.", "medium"),
    ],
    "lighting": [
        ("Көше шамдары жанбайды", "Көшедегі бірнеше шам кешкі уақытта мүлде жанбайды, көше қараңғы.", "medium"),
        ("Бағанадағы сым ашық тұр", "Жарық бағанасының қақпағы ашық, сымдар сыртта көрініп тұр.", "high"),
    ],
    "waste": [
        ("Қоқыс жәшіктері толып кеткен", "Аула ішіндегі қоқыс жәшіктері бірнеше күннен бері шығарылмаған.", "medium"),
        ("Заңсыз қоқыс үйіндісі", "Бос жерге құрылыс қалдықтары мен тұрмыстық қоқыс төгілген.", "low"),
    ],
    "water": [
        ("Су құбыры жарылған", "Жерден су атқылап, көше бойына ағып жатыр.", "high"),
        ("Кәріз люгі ашық", "Тротуардағы кәріз люгінің қақпағы жоқ, балалар үшін қауіпті.", "high"),
        ("Кәріз суы көшеге шыққан", "Кәріз жүйесі бітеліп, лас су көшеге шығып жатыр.", "medium"),
    ],
    "heating": [
        ("Жылу трассасынан бу шығып тұр", "Жер астындағы жылу құбырынан бу шығып, қар ерімей тұр.", "medium"),
    ],
    "greenery": [
        ("Құлауға шақ қалған ағаш", "Үлкен ағаш қисайып, тамыры көтеріліп кеткен, жолға құлауы мүмкін.", "high"),
        ("Саябақтағы суару жүйесі істемейді", "Көгалдар қурап барады, суару құбыры сынған.", "low"),
    ],
    "transport": [
        ("Бағдаршам жұмыс істемейді", "Қиылыстағы бағдаршам сөніп тұр, көліктер ретсіз өтуде.", "high"),
        ("Аялдама төбесі бұзылған", "Аялдаманың шатыры сынып, жолаушылар жаңбыр мен күннен қорғалмаған.", "low"),
    ],
    "hazard": [
        ("Балалар алаңындағы әткеншек сынған", "Әткеншектің темір бөлігі сынып, өткір шеті шығып тұр.", "high"),
        ("Қараусыз қалған құрылыс шұңқыры", "Қоршаусыз терең құрылыс шұңқыры қалған, түнде көрінбейді.", "high"),
    ],
}

PLAN = ["new"] * 10 + ["assigned"] * 8 + ["in_progress"] * 7 + ["resolved"] * 12 + ["rejected"] * 2


async def seed_organizations() -> dict[str, Organization]:
    async with SessionLocal() as session:
        existing = {org.slug: org for org in await session.scalars(select(Organization))}
        for item in ORGANIZATIONS:
            org = existing.get(item["slug"])
            if org is None:
                org = Organization(**item)
                session.add(org)
                existing[item["slug"]] = org
            else:
                org.name, org.description, org.color = item["name"], item["description"], item["color"]
        await session.commit()
        return existing


async def seed_demo_issues(organizations: dict[str, Organization]) -> int:
    rng = random.Random(42)
    now = datetime.now(timezone.utc)
    templates = [(category, *template) for category, items in TEMPLATES.items() for template in items]

    async with SessionLocal() as session:
        if await session.scalar(select(func.count()).select_from(Issue)):
            return 0

        for index, status in enumerate(PLAN):
            category, title, summary, severity = templates[index % len(templates)]
            organization = organizations[CATEGORIES[category]["organization"]]
            created = now - timedelta(days=rng.uniform(0.2, 14), hours=rng.uniform(0, 12))
            lat = CENTER[0] + rng.uniform(-0.018, 0.02)
            lng = CENTER[1] + rng.uniform(-0.035, 0.035)
            reports = rng.choice([1, 1, 1, 2, 3, 5])
            confirmations = rng.choice([0, 0, 1, 2, 4, 7])
            reporters = [f"demo-seed-{index:02d}-{n}" for n in range(reports)]

            issue = Issue(
                status=status,
                category=category,
                severity=severity,
                title=title,
                summary=summary,
                formal_text=(
                    f"{organization.name} басшылығына.\n\nҚызылорда қаласында ({lat:.5f}, {lng:.5f}) мына мәселе тіркелді: "
                    f"{summary} Тұрғындардың қауіпсіздігі мен жайлылығы үшін мәселені жақын арада шешуді сұраймыз."
                ),
                lat=lat,
                lng=lng,
                suggested_organization_id=organization.id,
                organization_id=organization.id if status in ("assigned", "in_progress", "resolved") else None,
                ai_status="done",
                ai_confidence=round(rng.uniform(0.78, 0.97), 2),
                reports_count=reports,
                confirmations_count=confirmations,
                created_at=created,
                updated_at=created,
            )
            session.add(issue)
            await session.flush()

            for n, reporter in enumerate(reporters):
                session.add(
                    Report(
                        issue_id=issue.id,
                        reporter_id=reporter,
                        text=summary,
                        lat=lat + rng.uniform(-0.0002, 0.0002),
                        lng=lng + rng.uniform(-0.0002, 0.0002),
                        created_at=created + timedelta(hours=n * 3),
                    )
                )
            for n in range(confirmations):
                session.add(Confirmation(issue_id=issue.id, reporter_id=f"demo-seed-{index:02d}-c{n}"))

            moment = created
            events = [("new", "citizen", "Шағым қабылданды"), ("new", "ai", f"ЖИ: {CATEGORIES[category]['name']}, ұсынылған мекеме — {organization.name}")]
            if status in ("assigned", "in_progress", "resolved"):
                events.append(("assigned", "moderator", f"{organization.name} мекемесіне жіберілді"))
            if status in ("in_progress", "resolved"):
                events.append(("in_progress", "organization", "Жұмыс басталды"))
            if status == "resolved":
                events.append(("resolved", "organization", "Мәселе шешілді"))
                events.append(("resolved", "ai", "ЖИ тексерісі: расталды — кейінгі суретте мәселе жойылған"))
            if status == "rejected":
                events.append(("rejected", "moderator", "Қайталанған шағым, мәселе бұрын шешілген"))

            for event_status, actor, note in events:
                moment = moment + timedelta(hours=rng.uniform(0.05, 20) if actor != "ai" else 0.001)
                session.add(StatusEvent(issue_id=issue.id, status=event_status, actor=actor, note=note, created_at=moment))

            issue.updated_at = moment
            if status == "resolved":
                issue.resolved_at = moment
                issue.fix_verified = True
                issue.fix_comment = "Кейінгі суретте мәселе жойылғаны көрінеді"
                issue.resolution_note = "Жұмыс аяқталды"
                issue.citizen_feedback = rng.choice(["confirmed", None])
            if status == "rejected":
                issue.rejection_reason = "Қайталанған шағым, мәселе бұрын шешілген"

        await session.commit()
        return len(PLAN)


async def seed_photo_demo(organizations: dict[str, Organization]) -> None:
    async with SessionLocal() as session:
        if await session.scalar(select(Report.id).where(Report.reporter_id == PHOTO_DEMO_REPORTER).limit(1)):
            return

        def photo(name: str) -> Media:
            data = (DEMO_MEDIA / name).read_bytes()
            media = Media(kind="photo", content_type="image/jpeg", size=len(data), data=data)
            session.add(media)
            return media

        before, after = photo("pothole_before.jpg"), photo("pothole_after.jpg")
        await session.flush()

        organization = organizations[CATEGORIES["road"]["organization"]]
        now = datetime.now(timezone.utc)
        created = now - timedelta(days=3, hours=4)
        lat, lng = 44.8512, 65.5162
        summary = "Қазыбек би көшесінде жолдың ортасында терең шұңқыр пайда болды, ішінде су тұр."
        issue = Issue(
            status="resolved",
            category="road",
            severity="high",
            title="Жолдағы терең шұңқыр",
            summary=summary,
            formal_text=(
                f"{organization.name} басшылығына.\n\nҚызылорда қаласында ({lat:.5f}, {lng:.5f}) мына мәселе тіркелді: "
                f"{summary} Тұрғындардың қауіпсіздігі мен жайлылығы үшін мәселені жақын арада шешуді сұраймыз."
            ),
            lat=lat,
            lng=lng,
            photo_id=before.id,
            after_photo_id=after.id,
            suggested_organization_id=organization.id,
            organization_id=organization.id,
            ai_status="done",
            ai_confidence=0.94,
            reports_count=1,
            confirmations_count=3,
            fix_verified=True,
            fix_comment="Кейінгі суретте шұңқыр жаңа асфальтпен толық жабылғаны көрінеді",
            resolution_note="Шұңқыр асфальтпен жабылды",
            created_at=created,
            updated_at=created,
        )
        session.add(issue)
        await session.flush()
        session.add(
            Report(
                issue_id=issue.id,
                reporter_id=PHOTO_DEMO_REPORTER,
                text=summary,
                photo_id=before.id,
                lat=lat,
                lng=lng,
                created_at=created,
            )
        )
        for n in range(3):
            session.add(Confirmation(issue_id=issue.id, reporter_id=f"{PHOTO_DEMO_REPORTER}-c{n}"))

        events = [
            ("new", "citizen", "Шағым қабылданды", 0),
            ("new", "ai", f"ЖИ: {CATEGORIES['road']['name']}, ұсынылған мекеме — {organization.name}", 0.01),
            ("assigned", "moderator", f"{organization.name} мекемесіне жіберілді", 2),
            ("in_progress", "organization", "Жұмыс басталды", 20),
            ("resolved", "organization", "Шұңқыр асфальтпен жабылды", 52),
            ("resolved", "ai", "ЖИ тексерісі: расталды — кейінгі суретте мәселе жойылған", 52.01),
        ]
        for status, actor, note, hours in events:
            session.add(StatusEvent(issue_id=issue.id, status=status, actor=actor, note=note, created_at=created + timedelta(hours=hours)))
        issue.updated_at = issue.resolved_at = created + timedelta(hours=52.01)
        await session.commit()


async def seed(with_demo_issues: bool = True) -> None:
    organizations = await seed_organizations()
    if with_demo_issues:
        await seed_demo_issues(organizations)
        await seed_photo_demo(organizations)


async def reset_and_seed() -> None:
    from app.db import Base, engine

    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.drop_all)
    await create_tables()
    await seed()


if __name__ == "__main__":
    asyncio.run(reset_and_seed())
