import math
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, UploadFile
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.catalog import CATEGORIES, SEVERITIES, SEVERITY_WEIGHT, STATUSES
from app.config import settings
from app.models import (
    Confirmation,
    Issue,
    Media,
    Notification,
    Organization,
    Report,
    ReportMedia,
    StaffNotification,
    StatusEvent,
)
from app.schemas import EventOut, IssueDetail, IssueOut, MediaOut, OrganizationOut, ReportOut, WarrantyCaseOut
from app.services import ai
from app.services.media import is_video, save_photo, save_video

OPEN_STATUSES = ("new", "assigned", "in_progress")
EARTH_RADIUS_M = 6_371_000


def media_url(media_id: str | None) -> str | None:
    return f"/api/v1/media/{media_id}" if media_id else None


def organization_out(org: Organization | None) -> OrganizationOut | None:
    if org is None:
        return None
    return OrganizationOut(id=org.id, slug=org.slug, name=org.name, description=org.description, color=org.color)


def priority(issue: Issue) -> float:
    votes = issue.reports_count + issue.confirmations_count
    boost = 1.5 if issue.warranty_of_id is not None else 1.0
    return round(SEVERITY_WEIGHT.get(issue.severity, 2.0) * (1 + math.log(max(votes, 1))) * boost, 2)


def issue_out(issue: Issue) -> IssueOut:
    return IssueOut(
        id=issue.id,
        status=issue.status,
        status_label=STATUSES.get(issue.status, issue.status),
        category=issue.category,
        category_label=CATEGORIES.get(issue.category, CATEGORIES["other"])["name"],
        severity=issue.severity,
        severity_label=SEVERITIES.get(issue.severity, issue.severity),
        title=issue.title,
        summary=issue.summary,
        lat=issue.lat,
        lng=issue.lng,
        address=issue.address_hint,
        photo_url=media_url(issue.photo_id),
        after_photo_url=media_url(issue.after_photo_id),
        organization=organization_out(issue.organization),
        reports_count=issue.reports_count,
        confirmations_count=issue.confirmations_count,
        priority=priority(issue),
        ai_flagged=issue.ai_flagged,
        ai_status=issue.ai_status,
        citizen_feedback=issue.citizen_feedback,
        warranty_case=issue.warranty_of_id is not None,
        contractor=issue.contractor,
        warranty_until=issue.warranty_until,
        created_at=issue.created_at,
        updated_at=issue.updated_at,
        resolved_at=issue.resolved_at,
    )


def report_media(report: Report) -> list[MediaOut]:
    if report.media:
        return [MediaOut(url=media_url(item.media_id) or "", kind=item.kind) for item in report.media]
    items = []
    if report.photo_id:
        items.append(MediaOut(url=media_url(report.photo_id) or "", kind="photo"))
    if report.video_id:
        items.append(MediaOut(url=media_url(report.video_id) or "", kind="video"))
    return items


def issue_media(issue: Issue) -> list[MediaOut]:
    seen: set[str] = set()
    items: list[MediaOut] = []
    for item in [item for report in issue.reports for item in report_media(report)]:
        if item.url not in seen:
            seen.add(item.url)
            items.append(item)
    cover = media_url(issue.photo_id)
    if cover and cover not in seen:
        items.insert(0, MediaOut(url=cover, kind="photo"))
    return items


def warranty_out(issue: Issue) -> WarrantyCaseOut | None:
    previous = issue.warranty_of
    if previous is None:
        return None
    return WarrantyCaseOut(
        previous_issue_id=previous.id,
        previous_title=previous.title,
        fixed_at=previous.resolved_at,
        contractor=previous.contractor,
        warranty_until=previous.warranty_until,
        before_photo_url=media_url(previous.photo_id),
        after_photo_url=media_url(previous.after_photo_id),
        ai_confirmed=issue.warranty_ai_match,
        ai_comment=issue.warranty_ai_comment,
    )


def issue_detail(issue: Issue) -> IssueDetail:
    return IssueDetail(
        **issue_out(issue).model_dump(),
        formal_text=issue.formal_text,
        video_url=media_url(issue.video_id),
        suggested_organization=organization_out(issue.suggested_organization),
        ai_confidence=issue.ai_confidence,
        ai_flag_reason=issue.ai_flag_reason,
        rejection_reason=issue.rejection_reason,
        resolution_note=issue.resolution_note,
        fix_verified=issue.fix_verified,
        fix_comment=issue.fix_comment,
        warranty=warranty_out(issue),
        events=[
            EventOut(
                status=event.status,
                status_label=STATUSES.get(event.status, event.status),
                actor=event.actor,
                note=event.note,
                created_at=event.created_at,
            )
            for event in issue.events
        ],
        reports=[
            ReportOut(
                id=report.id,
                text=report.text,
                photo_url=media_url(report.photo_id),
                video_url=media_url(report.video_id),
                media=report_media(report),
                lat=report.lat,
                lng=report.lng,
                created_at=report.created_at,
            )
            for report in issue.reports
        ],
        media=issue_media(issue),
    )


async def get_issue(session: AsyncSession, issue_id: int) -> Issue:
    result = await session.execute(
        select(Issue)
        .where(Issue.id == issue_id)
        .options(selectinload(Issue.reports), selectinload(Issue.events))
        .execution_options(populate_existing=True)
    )
    issue = result.scalar_one_or_none()
    if issue is None:
        raise HTTPException(status_code=404, detail="Мәселе табылмады")
    return issue


async def get_organization(session: AsyncSession, slug: str) -> Organization:
    organization = await session.scalar(select(Organization).where(Organization.slug == slug))
    if organization is None:
        raise HTTPException(status_code=404, detail="Мекеме табылмады")
    return organization


def distance_m(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lng2 - lng1)
    a = math.sin(d_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    return 2 * EARTH_RADIUS_M * math.asin(math.sqrt(a))


async def find_duplicate(session: AsyncSession, category: str, lat: float, lng: float) -> Issue | None:
    radius = settings.duplicate_radius_m
    d_lat = radius / 111_320
    d_lng = radius / (111_320 * max(math.cos(math.radians(lat)), 0.01))
    candidates = await session.scalars(
        select(Issue).where(
            Issue.category == category,
            Issue.status.in_(OPEN_STATUSES),
            Issue.ai_flagged.is_(False),
            Issue.lat.between(lat - d_lat, lat + d_lat),
            Issue.lng.between(lng - d_lng, lng + d_lng),
        )
    )
    best: tuple[float, Issue] | None = None
    for candidate in candidates:
        distance = distance_m(lat, lng, candidate.lat, candidate.lng)
        if distance <= radius and (best is None or distance < best[0]):
            best = (distance, candidate)
    return best[1] if best else None


async def find_warranty_fix(session: AsyncSession, lat: float, lng: float) -> Issue | None:
    radius = settings.warranty_radius_m
    d_lat = radius / 111_320
    d_lng = radius / (111_320 * max(math.cos(math.radians(lat)), 0.01))
    candidates = await session.scalars(
        select(Issue).where(
            Issue.status == "resolved",
            Issue.warranty_until > datetime.now(timezone.utc),
            Issue.lat.between(lat - d_lat, lat + d_lat),
            Issue.lng.between(lng - d_lng, lng + d_lng),
        )
    )
    best: tuple[float, Issue] | None = None
    for candidate in candidates:
        distance = distance_m(lat, lng, candidate.lat, candidate.lng)
        if distance <= radius and (best is None or distance < best[0]):
            best = (distance, candidate)
    return best[1] if best else None


def kk_date(value: datetime | None) -> str:
    return value.strftime("%d.%m.%Y") if value else "—"


def warranty_letter(previous: Issue, organization: Organization, summary: str, lat: float, lng: float) -> str:
    return (
        f"{organization.name} басшылығына.\n\nҚызылорда қаласында ({lat:.5f}, {lng:.5f}) {kk_date(previous.resolved_at)} күні "
        f"«{previous.title}» мәселесі жөнделген (мердігер — {previous.contractor or 'көрсетілмеген'}). "
        f"Сол жерде ақау қайта шықты: {summary} Жөндеудің кепілдік мерзімі {kk_date(previous.warranty_until)} дейін. "
        "Шарттағы кепілдік міндеттемесі бойынша қайта жөндеуді мердігердің өз есебінен жүргізуді талап етеміз."
    )


def add_event(session: AsyncSession, issue: Issue, status: str, actor: str, note: str = "") -> None:
    session.add(StatusEvent(issue_id=issue.id, status=status, actor=actor, note=note))


async def reporter_ids(session: AsyncSession, issue_id: int) -> set[str]:
    reports = await session.scalars(select(Report.reporter_id).where(Report.issue_id == issue_id))
    confirmations = await session.scalars(select(Confirmation.reporter_id).where(Confirmation.issue_id == issue_id))
    return set(reports) | set(confirmations)


async def notify(session: AsyncSession, issue: Issue, message: str) -> None:
    for reporter_id in await reporter_ids(session, issue.id):
        session.add(Notification(reporter_id=reporter_id, issue_id=issue.id, message=message))


def notify_staff(session: AsyncSession, issue: Issue, audience: str, message: str) -> None:
    organization_id = issue.organization_id if audience == "organization" else None
    if audience == "organization" and organization_id is None:
        return
    session.add(StaffNotification(audience=audience, organization_id=organization_id, issue_id=issue.id, message=message))


def validate_coordinates(lat: float, lng: float) -> None:
    if not (-90 <= lat <= 90 and -180 <= lng <= 180):
        raise HTTPException(status_code=422, detail="Координаталар қате")


async def save_uploads(session: AsyncSession, uploads: list[UploadFile]) -> list[Media]:
    if len(uploads) > settings.max_media_files:
        raise HTTPException(status_code=422, detail=f"Ең көбі {settings.max_media_files} фото немесе видео")
    if sum(upload.size or 0 for upload in uploads) > settings.max_upload_bytes:
        raise HTTPException(status_code=413, detail="Файлдардың жалпы көлемі 50 МБ-тан аспауы керек")
    saved = []
    for upload in uploads:
        saved.append(await save_video(session, upload) if is_video(upload) else await save_photo(session, upload))
    return saved


def attach_media(session: AsyncSession, report: Report, media: list[Media]) -> None:
    for position, item in enumerate(media):
        session.add(ReportMedia(report_id=report.id, media_id=item.id, kind=item.kind, position=position))


async def submit(
    session: AsyncSession,
    reporter_id: str,
    text: str,
    lat: float,
    lng: float,
    uploads: list[UploadFile],
    address: str = "",
) -> tuple[Issue, bool, bool]:
    address = address.strip()
    validate_coordinates(lat, lng)
    uploads = [upload for upload in uploads if upload.filename or upload.size]
    if not uploads and not text.strip():
        raise HTTPException(status_code=422, detail="Сурет, видео немесе мәтін қажет")

    media = await save_uploads(session, uploads)
    photos = [item for item in media if item.kind == "photo"]
    videos = [item for item in media if item.kind == "video"]
    first_photo = photos[0] if photos else None
    first_video = videos[0] if videos else None

    previous = await find_warranty_fix(session, lat, lng) if not address and photos else None
    previous_fix = None
    if previous is not None:
        previous_fix = ai.PreviousFix(
            title=previous.title,
            contractor=previous.contractor or "көрсетілмеген",
            fixed_at=kk_date(previous.resolved_at),
            warranty_until=kk_date(previous.warranty_until),
            after_photo=await media_bytes(session, previous.after_photo_id),
        )

    analysis = await ai.analyze_issue(
        [item.data for item in photos], text, lat, lng, address, len(videos), previous_fix
    )
    category = analysis.category if analysis else "other"

    warranty_match: bool | None = None
    if previous is not None:
        if analysis is None:
            category = previous.category
        elif isinstance(analysis, ai.WarrantyAnalysis) and analysis.is_valid_problem and analysis.category == previous.category:
            warranty_match = analysis.same_defect_returned
            if not warranty_match:
                previous = None
        else:
            previous = None

    duplicate = None
    if not address and (analysis is None or analysis.is_valid_problem):
        duplicate = await find_duplicate(session, category, lat, lng)

    if duplicate is not None:
        report = Report(
            issue_id=duplicate.id,
            reporter_id=reporter_id,
            text=text,
            photo_id=first_photo.id if first_photo else None,
            video_id=first_video.id if first_video else None,
            lat=lat,
            lng=lng,
        )
        session.add(report)
        await session.flush()
        attach_media(session, report, media)
        duplicate.reports_count += 1
        if duplicate.photo_id is None and first_photo is not None:
            duplicate.photo_id = first_photo.id
        if duplicate.video_id is None and first_video is not None:
            duplicate.video_id = first_video.id
        add_event(session, duplicate, duplicate.status, "ai", f"Жаңа шағым біріктірілді, барлығы {duplicate.reports_count} шағым")
        await session.commit()
        return await get_issue(session, duplicate.id), True, analysis is not None

    suggested_slug = CATEGORIES[category]["organization"]
    suggested = await get_organization(session, suggested_slug)
    if previous is not None and previous.organization_id:
        suggested = await session.get(Organization, previous.organization_id) or suggested
    fallback_title = (text.strip()[:60] or "Жаңа шағым")
    if previous is not None and analysis is None:
        fallback_title = f"Қайта шыққан ақау: {previous.title}"

    issue = Issue(
        status="new",
        category=category,
        severity=analysis.severity if analysis else "medium",
        title=analysis.title if analysis else fallback_title,
        summary=analysis.summary if analysis else text.strip(),
        formal_text=(
            analysis.formal_text
            if analysis
            else warranty_letter(previous, suggested, text.strip(), lat, lng)
            if previous is not None
            else text.strip()
        ),
        lat=lat,
        lng=lng,
        address_hint=address,
        suggested_organization_id=suggested.id,
        photo_id=first_photo.id if first_photo else None,
        video_id=first_video.id if first_video else None,
        ai_status="done" if analysis else "failed",
        ai_confidence=analysis.confidence if analysis else None,
        ai_flagged=bool(analysis and not analysis.is_valid_problem),
        ai_flag_reason=(analysis.invalid_reason or None) if analysis and not analysis.is_valid_problem else None,
        warranty_of_id=previous.id if previous is not None else None,
        warranty_ai_match=warranty_match,
        warranty_ai_comment=analysis.warranty_comment if isinstance(analysis, ai.WarrantyAnalysis) and previous is not None else None,
    )
    if previous is not None and analysis is None:
        issue.severity = previous.severity
    session.add(issue)
    await session.flush()
    report = Report(
        issue_id=issue.id,
        reporter_id=reporter_id,
        text=text,
        photo_id=issue.photo_id,
        video_id=issue.video_id,
        lat=lat,
        lng=lng,
    )
    session.add(report)
    await session.flush()
    attach_media(session, report, media)
    add_event(session, issue, "new", "citizen", "Шағым қабылданды")
    if analysis:
        note = f"ЖИ: {CATEGORIES[category]['name']}, ұсынылған мекеме — {suggested.name}"
        if issue.ai_flagged:
            note = f"ЖИ: шағым күмәнді — {issue.ai_flag_reason or 'мәселе анықталмады'}"
        add_event(session, issue, "new", "ai", note)
    if previous is not None:
        add_event(
            session,
            issue,
            "new",
            "ai",
            f"Кепілдік жағдайы: бұл орын {kk_date(previous.resolved_at)} жөнделген "
            f"({previous.contractor or 'мердігер көрсетілмеген'}), кепілдік {kk_date(previous.warranty_until)} дейін",
        )
    notify_staff(
        session,
        issue,
        "moderator",
        f"Кепілдік жағдайы: «{issue.title}»" if previous is not None else f"Жаңа шағым: «{issue.title}»",
    )
    await session.commit()
    return await get_issue(session, issue.id), False, analysis is not None


async def confirm(session: AsyncSession, issue_id: int, reporter_id: str) -> Issue:
    issue = await get_issue(session, issue_id)
    if issue.status not in OPEN_STATUSES:
        raise HTTPException(status_code=409, detail="Бұл мәселе жабылған")
    if reporter_id in await reporter_ids(session, issue_id):
        raise HTTPException(status_code=409, detail="Сіз бұл мәселені растап қойғансыз")
    session.add(Confirmation(issue_id=issue_id, reporter_id=reporter_id))
    issue.confirmations_count += 1
    await session.commit()
    return await get_issue(session, issue_id)


async def unconfirm(session: AsyncSession, issue_id: int, reporter_id: str) -> Issue:
    issue = await get_issue(session, issue_id)
    if issue.status not in OPEN_STATUSES:
        raise HTTPException(status_code=409, detail="Бұл мәселе жабылған")
    confirmation = await session.scalar(
        select(Confirmation).where(Confirmation.issue_id == issue_id, Confirmation.reporter_id == reporter_id)
    )
    if confirmation is None:
        raise HTTPException(status_code=409, detail="Сіз бұл мәселені растамағансыз")
    await session.delete(confirmation)
    issue.confirmations_count = max(0, issue.confirmations_count - 1)
    await session.commit()
    return await get_issue(session, issue_id)


async def assign(
    session: AsyncSession, issue_id: int, organization_slug: str, category: str | None, severity: str | None, note: str
) -> Issue:
    issue = await get_issue(session, issue_id)
    if issue.status not in ("new", "assigned"):
        raise HTTPException(status_code=409, detail="Бұл кезеңде мекемеге жіберуге болмайды")
    if category is not None:
        if category not in CATEGORIES:
            raise HTTPException(status_code=422, detail="Санат қате")
        issue.category = category
    if severity is not None:
        if severity not in SEVERITIES:
            raise HTTPException(status_code=422, detail="Қауіп деңгейі қате")
        issue.severity = severity
    organization = await get_organization(session, organization_slug)
    issue.organization_id = organization.id
    issue.status = "assigned"
    issue.ai_flagged = False
    default_note = f"{organization.name} мекемесіне жіберілді"
    if issue.warranty_of is not None:
        contractor = issue.warranty_of.contractor or "мердігер"
        default_note = f"{organization.name} мекемесіне кепілдік бойынша жіберілді: жөндеу {contractor} есебінен"
    add_event(session, issue, "assigned", "moderator", note or default_note)
    await notify(session, issue, f"«{issue.title}» шағымыңыз {organization.name} мекемесіне жіберілді.")
    notify_staff(
        session,
        issue,
        "organization",
        f"Кепілдік бойынша тапсырма: «{issue.title}»" if issue.warranty_of is not None else f"Жаңа тапсырма: «{issue.title}»",
    )
    await session.commit()
    return await get_issue(session, issue_id)


async def reject(session: AsyncSession, issue_id: int, reason: str) -> Issue:
    issue = await get_issue(session, issue_id)
    if issue.status not in ("new", "assigned"):
        raise HTTPException(status_code=409, detail="Бұл кезеңде қабылдамауға болмайды")
    issue.status = "rejected"
    issue.rejection_reason = reason
    add_event(session, issue, "rejected", "moderator", reason)
    await notify(session, issue, f"«{issue.title}» шағымыңыз қабылданбады: {reason}")
    await session.commit()
    return await get_issue(session, issue_id)


async def start(session: AsyncSession, issue_id: int, organization_slug: str, note: str) -> Issue:
    issue = await get_issue(session, issue_id)
    ensure_owner(issue, organization_slug)
    if issue.status != "assigned":
        raise HTTPException(status_code=409, detail="Жұмысты тек жіберілген мәселе бойынша бастауға болады")
    issue.status = "in_progress"
    add_event(session, issue, "in_progress", "organization", note or "Жұмыс басталды")
    await notify(session, issue, f"«{issue.title}» бойынша жұмыс басталды.")
    await session.commit()
    return await get_issue(session, issue_id)


def ensure_owner(issue: Issue, organization_slug: str) -> None:
    if issue.organization is None or issue.organization.slug != organization_slug:
        raise HTTPException(status_code=403, detail="Бұл мәселе басқа мекемеге жіберілген")


async def media_bytes(session: AsyncSession, media_id: str | None) -> bytes | None:
    if media_id is None:
        return None
    return await session.scalar(select(Media.data).where(Media.id == media_id))


def apply_resolution(
    session: AsyncSession,
    issue: Issue,
    after_photo_id: str,
    note: str,
    contractor: str,
    warranty_months: int | None,
    fix_verified: bool | None,
    fix_comment: str | None,
) -> None:
    issue.status = "resolved"
    issue.after_photo_id = after_photo_id
    issue.resolution_note = note or None
    issue.resolved_at = datetime.now(timezone.utc)
    previous_contractor = issue.warranty_of.contractor if issue.warranty_of else None
    issue.contractor = contractor.strip() or previous_contractor or None
    months = warranty_months if warranty_months is not None else settings.warranty_months_default
    issue.warranty_until = issue.resolved_at + timedelta(days=round(months * 30.44)) if months > 0 else None
    issue.fix_verified = fix_verified
    issue.fix_comment = fix_comment
    issue.citizen_feedback = None
    add_event(session, issue, "resolved", "organization", note or "Мәселе шешілді")
    if fix_verified:
        add_event(session, issue, "resolved", "ai", f"ЖИ тексерісі: расталды — {fix_comment}")


async def resolve(
    session: AsyncSession,
    issue_id: int,
    organization_slug: str,
    after_photo: UploadFile,
    note: str,
    contractor: str = "",
    warranty_months: int | None = None,
) -> tuple[Issue, bool, ai.FixVerification | None]:
    issue = await get_issue(session, issue_id)
    ensure_owner(issue, organization_slug)
    if issue.status not in ("assigned", "in_progress"):
        raise HTTPException(status_code=409, detail="Бұл мәселені қазір жабуға болмайды")

    after = await save_photo(session, after_photo)
    before = await media_bytes(session, issue.photo_id)
    verification = await ai.verify_fix(before, after.data, issue.title, note)

    if verification is not None and not verification.is_fixed:
        add_event(session, issue, issue.status, "ai", f"ЖИ тексерісі: мәселе әлі шешілмеген — {verification.comment}")
        await session.commit()
        return await get_issue(session, issue_id), False, verification

    apply_resolution(
        session,
        issue,
        after.id,
        note,
        contractor,
        warranty_months,
        verification.is_fixed if verification else None,
        verification.comment if verification else None,
    )
    await notify(session, issue, f"«{issue.title}» мәселесі шешілді! Расымен шешілгенін растаңыз.")
    await session.commit()
    return await get_issue(session, issue_id), True, verification


async def feedback(session: AsyncSession, issue_id: int, reporter_id: str, fixed: bool, comment: str) -> Issue:
    issue = await get_issue(session, issue_id)
    if issue.status != "resolved":
        raise HTTPException(status_code=409, detail="Мәселе әлі шешілмеген")
    if reporter_id not in await reporter_ids(session, issue_id):
        raise HTTPException(status_code=403, detail="Тек шағым иесі растай алады")
    if fixed:
        issue.citizen_feedback = "confirmed"
        add_event(session, issue, "resolved", "citizen", comment or "Тұрғын шешілгенін растады")
    else:
        issue.citizen_feedback = "disputed"
        issue.status = "assigned"
        issue.resolved_at = None
        add_event(session, issue, "assigned", "citizen", comment or "Тұрғын: мәселе шешілмеген, қайта ашылды")
        notify_staff(session, issue, "moderator", f"Тұрғын жұмысты қабылдамады: «{issue.title}»")
        notify_staff(session, issue, "organization", f"Тұрғын жұмысты қабылдамады: «{issue.title}»")
    await session.commit()
    return await get_issue(session, issue_id)


async def list_issues(
    session: AsyncSession,
    statuses: list[str] | None = None,
    category: str | None = None,
    organization_slug: str | None = None,
    include_flagged: bool = False,
    limit: int = 500,
    warranty: bool | None = None,
    flagged: bool | None = None,
    disputed: bool | None = None,
) -> list[Issue]:
    query = select(Issue)
    if warranty is not None:
        query = query.where(Issue.warranty_of_id.is_not(None) if warranty else Issue.warranty_of_id.is_(None))
    if flagged is not None:
        query = query.where(Issue.ai_flagged.is_(flagged))
    if disputed is not None:
        query = query.where((Issue.citizen_feedback == "disputed") if disputed else or_(Issue.citizen_feedback.is_(None), Issue.citizen_feedback != "disputed"))
    if statuses:
        query = query.where(Issue.status.in_(statuses))
    if category:
        query = query.where(Issue.category == category)
    if organization_slug:
        organization = await get_organization(session, organization_slug)
        query = query.where(Issue.organization_id == organization.id)
    if not include_flagged:
        query = query.where(or_(Issue.ai_flagged.is_(False), Issue.status != "new"))
    query = query.order_by(Issue.created_at.desc()).limit(limit)
    return list(await session.scalars(query))


async def issues_of_reporter(session: AsyncSession, reporter_id: str) -> list[Issue]:
    reported = select(Report.issue_id).where(Report.reporter_id == reporter_id)
    confirmed = select(Confirmation.issue_id).where(Confirmation.reporter_id == reporter_id)
    result = await session.scalars(
        select(Issue).where(or_(Issue.id.in_(reported), Issue.id.in_(confirmed))).order_by(Issue.updated_at.desc())
    )
    return list(result)
