import asyncio
import random
from pathlib import Path
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select

from app.catalog import CATEGORIES, ORGANIZATIONS
from app.db import SessionLocal, create_tables
from app.config import settings
from app.models import (
    Confirmation,
    Issue,
    Media,
    Notification,
    Organization,
    Remark,
    RepairReport,
    Report,
    ReportMedia,
    StaffNotification,
    StatusEvent,
    User,
)
from app.services import reports as report_service

CENTER = (44.8528, 65.5089)
DEMO_MEDIA = Path(__file__).parent / "demo_media"
PHOTO_DEMO_REPORTER = "demo-photo-pothole"
DEMO_CITIZEN = "demo-citizen"
WARRANTY_DEMO_REPORTER = "demo-warranty"
LIVE_DEMO_REPORTER = "demo-live-pothole"

CONTRACTORS = {
    "road": "«Демо Жол Сервис» ЖШС",
    "lighting": "«Демо Жарық» ЖШС",
    "waste": "«Демо Тазалық» ЖШС",
    "water": "«Демо Су Құрылыс» ЖШС",
    "heating": "«Демо Жылу» ЖШС",
    "greenery": "«Демо Көгал» ЖШС",
    "transport": "«Демо Жол Сервис» ЖШС",
    "hazard": "«Демо Қала Құрылыс» ЖШС",
    "other": "«Демо Қала Құрылыс» ЖШС",
}
WEAK_CONTRACTOR = "«Демо Асфальт» ЖШС"

CONTRACTOR_BINS = {
    "«Демо Жол Сервис» ЖШС": "000000000101",
    "«Демо Жарық» ЖШС": "000000000102",
    "«Демо Тазалық» ЖШС": "000000000103",
    "«Демо Су Құрылыс» ЖШС": "000000000104",
    "«Демо Жылу» ЖШС": "000000000105",
    "«Демо Көгал» ЖШС": "000000000106",
    "«Демо Қала Құрылыс» ЖШС": "000000000107",
    "«Демо Асфальт» ЖШС": "000000000108",
}

REQUISITES = {
    "roads": ("«Жол қызметі» ММ (демо)", "Жол қызметінің басшысы", "Әлиев Д. (демо)"),
    "lighting": ("«Қалалық жарық қызметі» ММ (демо)", "Қызмет басшысы", "Серікова А. (демо)"),
    "sanitation": ("«Тазалық қызметі» ММ (демо)", "Қызмет басшысы", "Нұров Б. (демо)"),
    "water": ("«Су арнасы» МКК (демо)", "Директор", "Омаров Т. (демо)"),
    "heating": ("«Жылу желілері» МКК (демо)", "Директор", "Ахметова Г. (демо)"),
    "greenery": ("«Көгалдандыру қызметі» ММ (демо)", "Қызмет басшысы", "Жанов Р. (демо)"),
    "transport": ("«Көлік және жол қозғалысы бөлімі» ММ (демо)", "Бөлім басшысы", "Қасымов Н. (демо)"),
    "city_services": ("«Қалалық шаруашылық бөлімі» ММ (демо)", "Бөлім басшысы", "Бекова М. (демо)"),
}

WORK_ITEMS = {
    "road": [("Асфальтбетон жабынын шұңқырлап жөндеу, қалыңдығы 5 см", "м²", 6.5, 9800), ("Жөнделетін жерді кесу және тазалау", "м²", 6.5, 2100)],
    "lighting": [("Көше шамының жарық көзін ауыстыру (LED)", "дана", 1, 38500), ("Электр желісін тексеру және қалпына келтіру", "дана", 1, 12000)],
    "waste": [("Қоқысты шығару және аумақты тазалау", "м³", 4, 6500)],
    "water": [("Су құбырының зақымдалған бөлігін ауыстыру", "м", 3, 24000), ("Жер жұмыстары және жабынды қалпына келтіру", "м²", 4, 8700)],
    "heating": [("Жылу құбырының оқшаулауын қалпына келтіру", "м", 5, 15500)],
    "greenery": [("Құлаған ағашты кесу және шығару", "дана", 1, 45000)],
    "transport": [("Бағдаршам контроллерін жөндеу", "дана", 1, 62000)],
    "hazard": [("Люк қақпағын орнату", "дана", 1, 54000)],
    "other": [("Абаттандыру элементін жөндеу", "дана", 1, 30000)],
}
WARRANTY_DAYS = 3 * 365

WARRANTY_DEMO = [
    {
        "category": "road",
        "contractor": WEAK_CONTRACTOR,
        "fixed_days_ago": 240,
        "title": "Тротуар плиталары бұзылған",
        "summary": "Жаяу жүргінші жолындағы плиталар көтеріліп, сынып қалған.",
        "before": "walk1.jpg",
        "point": (44.8556, 65.5021),
        "returned": {
            "status": "assigned",
            "days_ago": 6,
            "photo": "walk2.jpg",
            "title": "Жөнделген тротуар қайта бұзылды",
            "summary": "Былтыр жөнделген тротуар плиталары қайта сынып, шұқырлар пайда болған.",
            "comment": "Жаңа суретте дәл сол учаскедегі плиталар қайта сынып, жабын бұзылғаны көрінеді",
        },
    },
    {
        "category": "road",
        "contractor": WEAK_CONTRACTOR,
        "fixed_days_ago": 150,
        "title": "Жол жиегі опырылған",
        "summary": "Жол жиегіндегі бордюр сынып, бөліктері жолға шығып жатыр.",
        "before": "kerb1.jpg",
        "point": (44.8467, 65.5233),
        "returned": {
            "status": "new",
            "days_ago": 2,
            "photo": "kerb1.jpg",
            "title": "Жаңа бордюр қайта сынды",
            "summary": "Жақында ауыстырылған бордюр қайта сынып, бөліктері жолға шашылған.",
            "comment": "Бордюрдің дәл сол бөлігі қайта сынғаны көрінеді, жөндеу сапасыз болған",
        },
    },
    {
        "category": "lighting",
        "contractor": "«Демо Жарық» ЖШС",
        "fixed_days_ago": 120,
        "title": "Көше шамдары жанбайды",
        "summary": "Көшедегі шам кешкі уақытта мүлде жанбайды, көше қараңғы.",
        "before": "lamp2.jpg",
        "point": (44.8603, 65.5129),
        "returned": {
            "status": "in_progress",
            "days_ago": 9,
            "photo": "lamp2.jpg",
            "title": "Жөнделген шам қайта сөнді",
            "summary": "Төрт ай бұрын жөнделген көше шамы қайтадан жанбай тұр.",
            "comment": "Сол бағанадағы шам қайта жанбай тұрғаны көрінеді",
        },
    },
    {
        "category": "lighting",
        "contractor": "«Демо Жарық» ЖШС",
        "fixed_days_ago": 200,
        "title": "Жарық бағанасы майысқан",
        "summary": "Жарық бағанасы соққыдан майысып, құлауы мүмкін еді.",
        "before": "light1.jpg",
        "point": (44.8418, 65.5052),
        "returned": None,
    },
]

CITIZEN_DEMO = [
    {
        "photos": ["manhole1.jpg"],
        "category": "hazard",
        "severity": "high",
        "status": "new",
        "hours_ago": 3,
        "title": "Жол жиегіндегі люк ашық тұр",
        "summary": "Көлік тұрағының қасындағы кәріз люгінің қақпағы алынып, жанына қойылған. Түнде адам құлап кетуі мүмкін.",
        "point": (44.8461, 65.5011),
        "confirmations": 2,
    },
    {
        "photos": ["garbage2.jpg"],
        "category": "waste",
        "severity": "low",
        "status": "new",
        "hours_ago": 9,
        "title": "Аялдамадағы қоқыс жәшігі толып кеткен",
        "summary": "Аялдамадағы қоқыс жәшігі толып, стақандар мен қорап жерге түсіп жатыр.",
        "point": (44.8549, 65.5203),
        "confirmations": 0,
    },
    {
        "photos": ["leak1.jpg", "leak2.jpg"],
        "category": "water",
        "severity": "high",
        "status": "in_progress",
        "hours_ago": 30,
        "title": "Жол астынан су ағып жатыр",
        "summary": "Жолдың шетінен таза су ағып, тротуар мен жолға жайылып жатыр. Құбыр жарылған сияқты.",
        "point": (44.8395, 65.4936),
        "confirmations": 5,
    },
    {
        "photos": ["walk1.jpg", "walk2.jpg"],
        "category": "road",
        "severity": "medium",
        "status": "assigned",
        "hours_ago": 46,
        "title": "Тротуар плиталары бұзылып жатыр",
        "summary": "Ағаш тамыры тротуарды көтеріп, плиталар сынып, шұқырлар пайда болған. Жүру қауіпті.",
        "point": (44.8577, 65.5112),
        "confirmations": 3,
    },
    {
        "photos": ["tree1.jpg"],
        "category": "greenery",
        "severity": "medium",
        "status": "in_progress",
        "hours_ago": 54,
        "title": "Ағаш құлап тротуарды жауып тұр",
        "summary": "Желден кейін ағаш түбімен құлап, тротуарды бөгеп тұр. Жаяу жүргіншілер көшеге шығып айналып өтеді.",
        "point": (44.8502, 65.4987),
        "confirmations": 1,
    },
    {
        "photos": ["main1.jpg"],
        "category": "water",
        "severity": "high",
        "status": "assigned",
        "hours_ago": 70,
        "title": "Су құбыры жарылып, көше суға толды",
        "summary": "Көшенің ортасынан су атқылап, бүкіл жол бойымен ағып жатыр. Көліктер өте алмайды.",
        "point": (44.8634, 65.5251),
        "confirmations": 4,
    },
    {
        "photos": ["light1.jpg"],
        "category": "lighting",
        "severity": "low",
        "status": "assigned",
        "hours_ago": 96,
        "title": "Көше шамының бағанасы зақымдалған",
        "summary": "Жарық бағанасы соққыдан майысып, скотчпен оралған. Шам кешке жанбайды.",
        "point": (44.8478, 65.5146),
        "confirmations": 0,
    },
    {
        "photos": ["garbage1.jpg"],
        "category": "waste",
        "severity": "medium",
        "status": "in_progress",
        "hours_ago": 120,
        "title": "Контейнер маңында қоқыс үйіліп қалған",
        "summary": "Контейнер толып, айналасына қоқыс шашылып жатыр. Мал келіп қоқыс ақтарады, иіс шығады.",
        "point": (44.8421, 65.5189),
        "confirmations": 6,
    },
    {
        "photos": ["dump1.jpg"],
        "category": "waste",
        "severity": "low",
        "status": "rejected",
        "hours_ago": 150,
        "title": "Ескі тоңазытқыштар мен жиһаз тасталған",
        "summary": "Ағаштар арасындағы соқпаққа ескі тоңазытқыш, жиһаз және тұрмыстық техника тасталған.",
        "point": (44.8702, 65.4890),
        "confirmations": 0,
        "rejection": "Бұл жер жеке меншік аумақ. Иесіне хабарланды, қала қызметтері бұл жерді тазалай алмайды.",
    },
]

TEMPLATES = {
    "road": [
        ("Жолдағы терең шұңқыр", "Көлік жүретін бөлікте үлкен шұңқыр пайда болған, көліктер айналып өтеді.", "high", "pothole_before.jpg"),
        ("Тротуар плиталары бұзылған", "Жаяу жүргінші жолындағы плиталар көтеріліп, сынып қалған.", "medium", "walk1.jpg"),
        ("Жол жиегі опырылған", "Жол жиегіндегі бордюр сынып, бөліктері жолға шығып жатыр.", "medium", "kerb1.jpg"),
    ],
    "lighting": [
        ("Көше шамдары жанбайды", "Көшедегі шам кешкі уақытта мүлде жанбайды, көше қараңғы.", "medium", "lamp2.jpg"),
        ("Жарық бағанасы майысқан", "Жарық бағанасы соққыдан майысып, скотчпен оралған, құлауы мүмкін.", "high", "light1.jpg"),
    ],
    "waste": [
        ("Қоқыс жәшіктері толып кеткен", "Қоқыс жәшігі толып, қалдықтар жерге шашылып жатыр.", "medium", "garbage2.jpg"),
        ("Заңсыз қоқыс үйіндісі", "Бос жерге ескі техника, жиһаз және тұрмыстық қоқыс төгілген.", "low", "dump1.jpg"),
    ],
    "water": [
        ("Су құбыры жарылған", "Жерден су атқылап, көше бойына ағып жатыр.", "high", "main1.jpg"),
        ("Кәріз люгі ашық", "Кәріз люгінің қақпағы алынып тасталған, адам құлауы мүмкін.", "high", "manhole1.jpg"),
        ("Кәріз суы көшеге шыққан", "Кәріз жүйесі бітеліп, су жолды басып қалған, көліктер әрең өтеді.", "medium", "flood1.jpg"),
        ("Жол шетіне су жайылып жатыр", "Жер астынан су шығып, жол мен тротуарға жайылып жатыр.", "medium", "leak1.jpg"),
    ],
    "greenery": [
        ("Ағаш құлап тротуарды бөгеп тұр", "Ағаш түбімен құлап, тротуарды жауып тұр, жаяу жүргіншілер айналып өтеді.", "high", "tree1.jpg"),
        ("Саябақтағы орындық сынған", "Саябақтағы орындық сынып, тақтайлары ойылып түскен.", "low", "bench1.jpg"),
    ],
    "transport": [
        ("Бағдаршам жұмыс істемейді", "Қиылыстағы бағдаршам сөніп тұр, көліктер ретсіз өтуде.", "high", "signal1.jpg"),
        ("Аялдаманың шынысы сынған", "Аялдаманың шыны қабырғалары сынып, жерде сынықтар шашылып жатыр.", "medium", "shelter1.jpg"),
    ],
    "hazard": [
        ("Балалар алаңындағы әткеншек сынған", "Әткеншектің бір шынжыры үзіліп, отырғышы салбырап тұр.", "high", "swing1.jpg"),
        ("Қараусыз қалған құрылыс шұңқыры", "Жол жанында терең құрылыс шұңқыры қалған, қоршауы толық емес.", "high", "trench1.jpg"),
    ],
}

RENAMED = {
    "Бағанадағы сым ашық тұр": "Жарық бағанасы майысқан",
    "Жылу трассасынан бу шығып тұр": "Жол шетіне су жайылып жатыр",
    "Құлауға шақ қалған ағаш": "Ағаш құлап тротуарды бөгеп тұр",
    "Саябақтағы суару жүйесі істемейді": "Саябақтағы орындық сынған",
    "Аялдама төбесі бұзылған": "Аялдаманың шынысы сынған",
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
            if not org.legal_name and item["slug"] in REQUISITES:
                apply_requisites(org)
        await session.commit()
        return existing


def apply_requisites(org: Organization) -> None:
    legal_name, position, head = REQUISITES[org.slug]
    number = list(REQUISITES).index(org.slug) + 1
    org.legal_name, org.head_position, org.head_name = legal_name, position, head
    org.bin = f"0000000000{number:02d}"
    org.address = f"Қызылорда қ., Демо көшесі, {number}"
    org.phone = f"+7 700 000 00 {number:02d}"


async def seed_demo_issues(organizations: dict[str, Organization]) -> int:
    rng = random.Random(42)
    now = datetime.now(timezone.utc)
    templates = [(category, *template) for category, items in TEMPLATES.items() for template in items]

    async with SessionLocal() as session:
        if await session.scalar(select(func.count()).select_from(Issue)):
            return 0

        for index, status in enumerate(PLAN):
            category, title, summary, severity, _ = templates[index % len(templates)]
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
        created = now - timedelta(days=150, hours=4)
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
            contractor=WEAK_CONTRACTOR,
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
        issue.warranty_until = issue.resolved_at + timedelta(days=WARRANTY_DAYS)
        await session.commit()


def formal_letter(organization: Organization, summary: str, lat: float, lng: float) -> str:
    return (
        f"{organization.name} басшылығына.\n\nҚызылорда қаласында ({lat:.5f}, {lng:.5f}) мына мәселе тіркелді: "
        f"{summary} Тұрғындардың қауіпсіздігі мен жайлылығы үшін мәселені жақын арада шешуді сұраймыз."
    )


async def seed_citizen_demo(organizations: dict[str, Organization]) -> None:
    async with SessionLocal() as session:
        if await session.scalar(select(Report.id).where(Report.reporter_id == DEMO_CITIZEN).limit(1)):
            return

        now = datetime.now(timezone.utc)
        for spec in CITIZEN_DEMO:
            media = []
            for name in spec["photos"]:
                data = (DEMO_MEDIA / name).read_bytes()
                item = Media(kind="photo", content_type="image/jpeg", size=len(data), data=data)
                session.add(item)
                media.append(item)
            await session.flush()

            category = spec["category"]
            organization = organizations[CATEGORIES[category]["organization"]]
            created = now - timedelta(hours=spec["hours_ago"])
            lat, lng = spec["point"]
            status = spec["status"]
            routed = status in ("assigned", "in_progress")
            issue = Issue(
                status=status,
                category=category,
                severity=spec["severity"],
                title=spec["title"],
                summary=spec["summary"],
                formal_text=formal_letter(organization, spec["summary"], lat, lng),
                lat=lat,
                lng=lng,
                photo_id=media[0].id,
                suggested_organization_id=organization.id,
                organization_id=organization.id if routed else None,
                ai_status="done",
                ai_confidence=0.9,
                reports_count=1,
                confirmations_count=spec["confirmations"],
                rejection_reason=spec.get("rejection"),
                created_at=created,
                updated_at=created,
            )
            session.add(issue)
            await session.flush()
            report = Report(
                issue_id=issue.id,
                reporter_id=DEMO_CITIZEN,
                text=spec["summary"],
                photo_id=media[0].id,
                lat=lat,
                lng=lng,
                created_at=created,
            )
            session.add(report)
            await session.flush()
            for position, item in enumerate(media):
                session.add(ReportMedia(report_id=report.id, media_id=item.id, kind="photo", position=position))
            for n in range(spec["confirmations"]):
                session.add(Confirmation(issue_id=issue.id, reporter_id=f"{DEMO_CITIZEN}-c{issue.id}-{n}"))

            span = spec["hours_ago"]
            events = [
                ("new", "citizen", "Шағым қабылданды", 0),
                ("new", "ai", f"ЖИ: {CATEGORIES[category]['name']}, ұсынылған мекеме — {organization.name}", 0.01),
            ]
            if status == "rejected":
                events.append(("rejected", "moderator", spec["rejection"], span * 0.2))
            if routed:
                events.append(("assigned", "moderator", f"{organization.name} мекемесіне жіберілді", span * 0.15))
            if status == "in_progress":
                events.append(("in_progress", "organization", "Жұмыс басталды", span * 0.6))
            for event_status, actor, note, hours in events:
                session.add(
                    StatusEvent(issue_id=issue.id, status=event_status, actor=actor, note=note, created_at=created + timedelta(hours=hours))
                )
            issue.updated_at = created + timedelta(hours=events[-1][3])

        photo_issue = await session.scalar(
            select(Report.issue_id).where(Report.reporter_id == PHOTO_DEMO_REPORTER).limit(1)
        )
        if photo_issue:
            session.add(Confirmation(issue_id=photo_issue, reporter_id=DEMO_CITIZEN))
            pothole = await session.get(Issue, photo_issue)
            if pothole:
                pothole.confirmations_count += 1
        await session.commit()


async def attach_template_photos() -> None:
    by_title = {
        title: (category, summary, severity, photo)
        for category, items in TEMPLATES.items()
        for title, summary, severity, photo in items
    }
    async with SessionLocal() as session:
        issues = (await session.scalars(select(Issue).where(Issue.photo_id.is_(None)))).all()
        cache: dict[str, Media] = {}
        for issue in issues:
            title = RENAMED.get(issue.title, issue.title)
            if title not in by_title:
                continue
            category, summary, severity, photo = by_title[title]
            if photo not in cache:
                data = (DEMO_MEDIA / photo).read_bytes()
                cache[photo] = Media(kind="photo", content_type="image/jpeg", size=len(data), data=data)
                session.add(cache[photo])
                await session.flush()
            if issue.title != title:
                organization = await session.get(Organization, issue.suggested_organization_id) if issue.suggested_organization_id else None
                issue.title, issue.summary, issue.category, issue.severity = title, summary, category, severity
                if organization:
                    issue.formal_text = formal_letter(organization, summary, issue.lat, issue.lng)
            issue.photo_id = cache[photo].id
            first = await session.scalar(select(Report).where(Report.issue_id == issue.id).order_by(Report.id).limit(1))
            if first and not first.photo_id and not first.media:
                first.photo_id = cache[photo].id
        await session.commit()


async def seed_warranty_demo(organizations: dict[str, Organization]) -> None:
    async with SessionLocal() as session:
        if await session.scalar(select(Issue.id).where(Issue.warranty_of_id.is_not(None)).limit(1)):
            return

        for issue in await session.scalars(
            select(Issue).where(Issue.status == "resolved", Issue.contractor.is_(None), Issue.resolved_at.is_not(None))
        ):
            issue.contractor = CONTRACTORS.get(issue.category, CONTRACTORS["other"])
            issue.warranty_until = issue.resolved_at + timedelta(days=WARRANTY_DAYS)

        media_cache: dict[str, Media] = {}

        async def photo(name: str) -> Media:
            if name not in media_cache:
                data = (DEMO_MEDIA / name).read_bytes()
                media_cache[name] = Media(kind="photo", content_type="image/jpeg", size=len(data), data=data)
                session.add(media_cache[name])
                await session.flush()
            return media_cache[name]

        now = datetime.now(timezone.utc)
        for index, spec in enumerate(WARRANTY_DEMO):
            category = spec["category"]
            organization = organizations[CATEGORIES[category]["organization"]]
            lat, lng = spec["point"]
            created = now - timedelta(days=spec["fixed_days_ago"] + 4)
            fixed_at = now - timedelta(days=spec["fixed_days_ago"])
            before = await photo(spec["before"])
            fixed = Issue(
                status="resolved",
                category=category,
                severity="medium",
                title=spec["title"],
                summary=spec["summary"],
                formal_text=formal_letter(organization, spec["summary"], lat, lng),
                lat=lat,
                lng=lng,
                photo_id=before.id,
                suggested_organization_id=organization.id,
                organization_id=organization.id,
                ai_status="done",
                ai_confidence=0.9,
                reports_count=1,
                confirmations_count=1,
                fix_verified=True,
                fix_comment="Кейінгі суретте мәселе жойылғаны көрінеді",
                resolution_note="Жұмыс аяқталды",
                contractor=spec["contractor"],
                created_at=created,
                updated_at=fixed_at,
                resolved_at=fixed_at,
                warranty_until=fixed_at + timedelta(days=WARRANTY_DAYS),
            )
            session.add(fixed)
            await session.flush()
            session.add(
                Report(
                    issue_id=fixed.id,
                    reporter_id=f"{WARRANTY_DEMO_REPORTER}-{index}-a",
                    text=spec["summary"],
                    photo_id=before.id,
                    lat=lat,
                    lng=lng,
                    created_at=created,
                )
            )
            for status, actor, note, moment in [
                ("new", "citizen", "Шағым қабылданды", created),
                ("assigned", "moderator", f"{organization.name} мекемесіне жіберілді", created + timedelta(hours=3)),
                ("in_progress", "organization", "Жұмыс басталды", created + timedelta(days=1)),
                ("resolved", "organization", f"Жұмыс аяқталды, мердігер — {spec['contractor']}", fixed_at),
            ]:
                session.add(StatusEvent(issue_id=fixed.id, status=status, actor=actor, note=note, created_at=moment))

            returned = spec["returned"]
            if returned is None:
                continue
            reported = now - timedelta(days=returned["days_ago"])
            image = await photo(returned["photo"])
            status = returned["status"]
            issue = Issue(
                status=status,
                category=category,
                severity="high",
                title=returned["title"],
                summary=returned["summary"],
                formal_text="",
                lat=lat + 0.00005,
                lng=lng + 0.00004,
                photo_id=image.id,
                suggested_organization_id=organization.id,
                organization_id=organization.id if status in ("assigned", "in_progress") else None,
                ai_status="done",
                ai_confidence=0.92,
                reports_count=1,
                confirmations_count=3,
                warranty_of_id=fixed.id,
                warranty_ai_match=True,
                warranty_ai_comment=returned["comment"],
                created_at=reported,
                updated_at=reported,
            )
            session.add(issue)
            await session.flush()
            issue.formal_text = (
                f"{organization.name} басшылығына.\n\nҚызылорда қаласында ({lat:.5f}, {lng:.5f}) {fixed_at:%d.%m.%Y} күні "
                f"«{fixed.title}» мәселесі жөнделген (мердігер — {fixed.contractor}). Сол жерде ақау қайта шықты: "
                f"{returned['summary']} Жөндеудің кепілдік мерзімі {fixed.warranty_until:%d.%m.%Y} дейін. "
                "Шарттағы кепілдік міндеттемесі бойынша қайта жөндеуді мердігердің өз есебінен жүргізуді талап етеміз."
            )
            session.add(
                Report(
                    issue_id=issue.id,
                    reporter_id=DEMO_CITIZEN if index == 0 else f"{WARRANTY_DEMO_REPORTER}-{index}-b",
                    text=returned["summary"],
                    photo_id=image.id,
                    lat=issue.lat,
                    lng=issue.lng,
                    created_at=reported,
                )
            )
            for n in range(3):
                session.add(Confirmation(issue_id=issue.id, reporter_id=f"{WARRANTY_DEMO_REPORTER}-{index}-c{n}"))
            events = [
                ("new", "citizen", "Шағым қабылданды", reported),
                ("new", "ai", f"ЖИ: {CATEGORIES[category]['name']}, ұсынылған мекеме — {organization.name}", reported + timedelta(seconds=30)),
                (
                    "new",
                    "ai",
                    f"Кепілдік жағдайы: бұл орын {fixed_at:%d.%m.%Y} жөнделген ({fixed.contractor}), "
                    f"кепілдік {fixed.warranty_until:%d.%m.%Y} дейін",
                    reported + timedelta(seconds=31),
                ),
            ]
            if status in ("assigned", "in_progress"):
                events.append(("assigned", "moderator", f"{organization.name} мекемесіне кепілдік бойынша жіберілді", reported + timedelta(hours=2)))
            if status == "in_progress":
                events.append(("in_progress", "organization", "Мердігер кепілдік бойынша жұмысты бастады", reported + timedelta(days=1)))
            for event_status, actor, note, moment in events:
                session.add(StatusEvent(issue_id=issue.id, status=event_status, actor=actor, note=note, created_at=moment))
            issue.updated_at = events[-1][3]

        await session.commit()


async def seed_reports() -> None:
    async with SessionLocal() as session:
        issue_ids = await session.scalars(
            select(Issue.id).where(
                Issue.status == "resolved",
                Issue.organization_id.is_not(None),
                Issue.id.not_in(select(RepairReport.issue_id)),
            )
        )
        for issue_id in list(issue_ids):
            issue = await report_service.get_issue(session, issue_id)
            report = report_service.build_report(issue, issue.organization, None)
            report.items = [
                {"name": name, "unit": unit, "quantity": quantity, "price": price}
                for name, unit, quantity, price in WORK_ITEMS.get(issue.category, WORK_ITEMS["other"])
            ]
            report.ai_text = (
                f"«{issue.title}» мәселесі бойынша жөндеу жұмыстары толық орындалды. "
                "Жұмысқа дейінгі және кейінгі суреттерді ЖИ салыстырды: ақау жойылғаны расталды."
            )
            report.contractor_bin = CONTRACTOR_BINS.get(report.contractor_name, "")
            report.contract_number = f"ДЕМО-{2026}/{issue.id:03d}"
            report.contract_date = "2026-01-15"
            report.status = "signed"
            report.created_at = report.signed_at = issue.resolved_at
            session.add(report)
        await session.commit()


async def seed_citizen_notifications() -> None:
    async with SessionLocal() as session:
        if await session.scalar(select(Notification.id).where(Notification.reporter_id == DEMO_CITIZEN).limit(1)):
            return
        issue_ids = select(Report.issue_id).where(Report.reporter_id == DEMO_CITIZEN)
        events = await session.scalars(
            select(StatusEvent)
            .where(StatusEvent.issue_id.in_(issue_ids), StatusEvent.actor.in_(("moderator", "organization")))
            .order_by(StatusEvent.created_at)
        )
        rows = []
        for event in events:
            issue = await session.get(Issue, event.issue_id)
            organization = await session.get(Organization, issue.organization_id) if issue.organization_id else None
            messages = {
                "assigned": f"«{issue.title}» шағымыңыз {organization.name if organization else 'мекемеге'} мекемесіне жіберілді.",
                "in_progress": f"«{issue.title}» бойынша жұмыс басталды.",
                "resolved": f"«{issue.title}» мәселесі шешілді! Расымен шешілгенін растаңыз.",
                "rejected": f"«{issue.title}» шағымыңыз қабылданбады: {issue.rejection_reason or 'себебі көрсетілмеген'}",
            }
            if event.status in messages:
                rows.append(Notification(reporter_id=DEMO_CITIZEN, issue_id=issue.id, message=messages[event.status], created_at=event.created_at))
        for index, row in enumerate(rows):
            row.is_read = index < len(rows) - 3
            session.add(row)
        await session.commit()


MODERATION_DEMO = "demo-moderation"


async def seed_moderation_demo(organizations: dict[str, Organization]) -> None:
    async with SessionLocal() as session:
        if await session.scalar(select(Report.id).where(Report.reporter_id.like(f"{MODERATION_DEMO}%")).limit(1)):
            return
        now = datetime.now(timezone.utc)
        roads = organizations["roads"]
        city = organizations[CATEGORIES["other"]["organization"]]

        def media(name: str) -> Media:
            data = (DEMO_MEDIA / name).read_bytes()
            item = Media(kind="photo", content_type="image/jpeg", size=len(data), data=data)
            session.add(item)
            return item

        specs = [
            {
                "key": "spam",
                "status": "new",
                "category": "other",
                "severity": "low",
                "title": "Мәселе анықталмады",
                "summary": "Мәтінде нақты қалалық мәселе жоқ.",
                "text": "сәлем тест тест",
                "point": (44.8489, 65.5007),
                "hours": 1,
                "photo": None,
                "ai_flagged": True,
                "ai_flag_reason": "Мәтінде қалалық мәселе сипатталмаған, сурет жоқ",
                "ai_status": "done",
                "events": [("new", "citizen", "Шағым қабылданды"), ("new", "ai", "ЖИ: шағым күмәнді — мәтінде қалалық мәселе сипатталмаған")],
            },
            {
                "key": "failed",
                "status": "new",
                "category": "other",
                "severity": "medium",
                "title": "Аулада орындық сынған",
                "summary": "Аулада орындық сынған, отыруға болмайды.",
                "text": "Аулада орындық сынған, отыруға болмайды",
                "point": (44.8441, 65.4987),
                "hours": 2,
                "photo": "bench1.jpg",
                "ai_flagged": False,
                "ai_flag_reason": None,
                "ai_status": "failed",
                "events": [("new", "citizen", "Шағым қабылданды")],
            },
            {
                "key": "disputed",
                "status": "assigned",
                "category": "road",
                "severity": "medium",
                "title": "Жол жиегіндегі ор жабылмаған",
                "summary": "Жөндеу жұмысынан кейін қазылған ор жабылмай қалған.",
                "text": "Жөндеуден кейін ор жабылмай қалды",
                "point": (44.8578, 65.5176),
                "hours": 70,
                "photo": "trench1.jpg",
                "ai_flagged": False,
                "ai_flag_reason": None,
                "ai_status": "done",
                "citizen_feedback": "disputed",
                "events": [
                    ("new", "citizen", "Шағым қабылданды"),
                    ("new", "ai", "ЖИ: Жол және тротуар, ұсынылған мекеме — Жол қызметі"),
                    ("assigned", "moderator", "Жол қызметі мекемесіне жіберілді"),
                    ("in_progress", "organization", "Жұмыс басталды"),
                    ("resolved", "organization", "Мәселе шешілді"),
                    ("assigned", "citizen", "Тұрғын: мәселе шешілмеген, ор әлі ашық тұр"),
                ],
            },
        ]
        for spec in specs:
            created = now - timedelta(hours=spec["hours"])
            lat, lng = spec["point"]
            photo = media(spec["photo"]) if spec["photo"] else None
            await session.flush()
            organization = roads if spec["category"] == "road" else city
            issue = Issue(
                status=spec["status"],
                category=spec["category"],
                severity=spec["severity"],
                title=spec["title"],
                summary=spec["summary"],
                formal_text=formal_letter(organization, spec["summary"], lat, lng) if spec["ai_status"] == "done" and not spec["ai_flagged"] else spec["text"],
                lat=lat,
                lng=lng,
                photo_id=photo.id if photo else None,
                suggested_organization_id=organization.id,
                organization_id=organization.id if spec["status"] == "assigned" else None,
                ai_status=spec["ai_status"],
                ai_confidence=0.35 if spec["ai_flagged"] else (0.88 if spec["ai_status"] == "done" else None),
                ai_flagged=spec["ai_flagged"],
                ai_flag_reason=spec["ai_flag_reason"],
                citizen_feedback=spec.get("citizen_feedback"),
                created_at=created,
                updated_at=created,
            )
            session.add(issue)
            await session.flush()
            session.add(
                Report(
                    issue_id=issue.id,
                    reporter_id=f"{MODERATION_DEMO}-{spec['key']}",
                    text=spec["text"],
                    photo_id=issue.photo_id,
                    lat=lat,
                    lng=lng,
                    created_at=created,
                )
            )
            step = timedelta(hours=spec["hours"] / (len(spec["events"]) + 1))
            for index, (status, actor, note) in enumerate(spec["events"]):
                moment = created + step * index + timedelta(seconds=index)
                session.add(StatusEvent(issue_id=issue.id, status=status, actor=actor, note=note, created_at=moment))
                issue.updated_at = moment
        await session.commit()


SEED_LOCK = 704_2026


async def seed(with_demo_issues: bool = True) -> None:
    from sqlalchemy import text

    from app.db import engine

    async with engine.connect() as lock:
        await lock.execute(text("SELECT pg_advisory_lock(:key)"), {"key": SEED_LOCK})
        try:
            await seed_all(with_demo_issues)
        finally:
            await lock.execute(text("SELECT pg_advisory_unlock(:key)"), {"key": SEED_LOCK})


async def seed_users(organizations: dict[str, Organization]) -> None:
    from app.services.auth import hash_password, verify_password

    accounts = [
        ("moderator@snappo.test", "Демо бақылаушы", "moderator", None),
        ("akimat@snappo.test", "Қала әкімдігі (демо)", "akimat", None),
        ("admin@snappo.test", "Демо әкімші", "admin", None),
    ] + [
        (f"{slug}@snappo.test", f"{org.name} (демо)", "organization", org.id) for slug, org in organizations.items()
    ]
    async with SessionLocal() as session:
        existing = {user.email: user for user in await session.scalars(select(User))}
        for email, name, role, organization_id in accounts:
            user = existing.get(email)
            if user is None:
                user = User(email=email, full_name=name, role=role, organization_id=organization_id, is_demo=True)
                session.add(user)
            if settings.demo_password and not (user.password_hash and verify_password(settings.demo_password, user.password_hash)):
                user.password_hash = hash_password(settings.demo_password)
        await session.commit()


async def seed_staff_notifications() -> None:
    async with SessionLocal() as session:
        if await session.scalar(select(StaffNotification.id).limit(1)):
            return
        issues = list(await session.scalars(select(Issue).where(Issue.status.in_(("new", "assigned")))))
        rows = []
        for issue in issues:
            if issue.status == "new":
                message = (
                    f"Кепілдік жағдайы: «{issue.title}»" if issue.warranty_of_id else f"Жаңа шағым: «{issue.title}»"
                )
                rows.append(StaffNotification(audience="moderator", issue_id=issue.id, message=message, created_at=issue.created_at))
            elif issue.organization_id:
                if issue.citizen_feedback == "disputed":
                    message = f"Тұрғын жұмысты қабылдамады: «{issue.title}»"
                    rows.append(StaffNotification(audience="moderator", issue_id=issue.id, message=message, created_at=issue.updated_at))
                else:
                    message = (
                        f"Кепілдік бойынша тапсырма: «{issue.title}»"
                        if issue.warranty_of_id
                        else f"Жаңа тапсырма: «{issue.title}»"
                    )
                rows.append(
                    StaffNotification(
                        audience="organization",
                        organization_id=issue.organization_id,
                        issue_id=issue.id,
                        message=message,
                        created_at=issue.updated_at,
                    )
                )
        session.add_all(rows)
        await session.commit()


async def seed_remarks() -> None:
    async with SessionLocal() as session:
        if await session.scalar(select(Remark.id).limit(1)):
            return
        akimat = await session.scalar(select(User).where(User.role == "akimat", User.is_demo.is_(True)).limit(1))
        if akimat is None:
            return
        now = datetime.now(timezone.utc)
        working = await session.scalar(
            select(Issue).where(Issue.status == "in_progress", Issue.organization_id.is_not(None)).order_by(Issue.created_at).limit(1)
        )
        if working is not None:
            session.add(
                Remark(
                    issue_id=working.id,
                    target="organization",
                    organization_id=working.organization_id,
                    text="Жұмыс ұзаққа созылып жатыр. Аяқталу мерзімін және кешігу себебін көрсетіңіз.",
                    author_id=akimat.id,
                    created_at=now - timedelta(hours=5),
                )
            )
        rejected = await session.scalar(select(Issue).where(Issue.status == "rejected").order_by(Issue.created_at).limit(1))
        if rejected is not None:
            session.add(
                Remark(
                    issue_id=rejected.id,
                    target="moderator",
                    text="Шағым неге қабылданбағанын нақтылаңыз: фотода мәселе анық көрінеді.",
                    status="answered",
                    response="Қайта қарадым: бұл қайталанған шағым, негізгі шағым мекемеге жіберілген.",
                    author_id=akimat.id,
                    created_at=now - timedelta(days=1, hours=3),
                    answered_at=now - timedelta(hours=20),
                )
            )
        await session.commit()


async def seed_live_demo(organizations: dict[str, Organization]) -> None:
    async with SessionLocal() as session:
        if await session.scalar(select(Report.id).where(Report.reporter_id == LIVE_DEMO_REPORTER).limit(1)):
            return
        data = (DEMO_MEDIA / "pothole_live_before.jpg").read_bytes()
        before = Media(kind="photo", content_type="image/jpeg", size=len(data), data=data)
        session.add(before)
        await session.flush()
        organization = organizations[CATEGORIES["road"]["organization"]]
        created = datetime.now(timezone.utc) - timedelta(hours=30)
        lat, lng = 44.8391, 65.5268
        summary = "Жолдың көлік жүретін бөлігінде терең шұңқыр пайда болған, ішінде су мен асфальт сынықтары жатыр."
        issue = Issue(
            status="in_progress",
            category="road",
            severity="high",
            title="Жолдағы терең шұңқыр",
            summary=summary,
            formal_text=formal_letter(organization, summary, lat, lng),
            lat=lat,
            lng=lng,
            photo_id=before.id,
            suggested_organization_id=organization.id,
            organization_id=organization.id,
            ai_status="done",
            ai_confidence=0.95,
            reports_count=1,
            confirmations_count=4,
            created_at=created,
            updated_at=created,
        )
        session.add(issue)
        await session.flush()
        session.add(
            Report(issue_id=issue.id, reporter_id=LIVE_DEMO_REPORTER, text="Жолда үлкен шұңқыр бар, көліктер айналып өтеді", photo_id=before.id, lat=lat, lng=lng, created_at=created)
        )
        for n in range(4):
            session.add(Confirmation(issue_id=issue.id, reporter_id=f"{LIVE_DEMO_REPORTER}-c{n}"))
        events = [
            ("new", "citizen", "Шағым қабылданды", 0),
            ("new", "ai", f"ЖИ: {CATEGORIES['road']['name']}, ұсынылған мекеме — {organization.name}", 0.01),
            ("assigned", "moderator", f"{organization.name} мекемесіне жіберілді", 1),
            ("in_progress", "organization", "Жұмыс басталды", 6),
        ]
        for status, actor, note, hours in events:
            session.add(StatusEvent(issue_id=issue.id, status=status, actor=actor, note=note, created_at=created + timedelta(hours=hours)))
        issue.updated_at = created + timedelta(hours=6)
        await session.commit()


async def seed_all(with_demo_issues: bool) -> None:
    organizations = await seed_organizations()
    await seed_users(organizations)
    if with_demo_issues:
        await seed_demo_issues(organizations)
        await seed_photo_demo(organizations)
        await seed_citizen_demo(organizations)
        await attach_template_photos()
        await seed_warranty_demo(organizations)
        await seed_reports()
        await seed_citizen_notifications()
        await seed_moderation_demo(organizations)
        await seed_staff_notifications()
        await seed_remarks()
        await seed_live_demo(organizations)


async def reset_and_seed() -> None:
    from app.db import Base, engine

    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.drop_all)
    await create_tables()
    await seed()


if __name__ == "__main__":
    asyncio.run(reset_and_seed())
