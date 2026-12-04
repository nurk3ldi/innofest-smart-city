from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.catalog import CATEGORIES
from app.config import settings
from app.models import Issue, Organization, RepairReport
from app.schemas import (
    OrganizationProfileOut,
    RepairReportOut,
    ReportItemOut,
    ReportUpdateIn,
    RequisitesIn,
)
from app.services import ai
from app.services.issues import (
    add_event,
    apply_resolution,
    ensure_owner,
    get_issue,
    get_organization,
    media_bytes,
    media_url,
    notify,
)
from app.services.media import save_photo

REQUISITE_FIELDS = ("legal_name", "bin", "address", "head_position", "head_name", "phone")
REQUIRED_FIELDS = ("legal_name", "bin", "address", "head_position", "head_name")


def requisites(org: Organization) -> dict:
    return {field: getattr(org, field) or "" for field in REQUISITE_FIELDS}


def profile_out(org: Organization) -> OrganizationProfileOut:
    data = requisites(org)
    return OrganizationProfileOut(
        slug=org.slug, name=org.name, complete=all(data[field] for field in REQUIRED_FIELDS), **data
    )


async def get_profile(session: AsyncSession, slug: str) -> OrganizationProfileOut:
    return profile_out(await get_organization(session, slug))


async def update_profile(session: AsyncSession, slug: str, body: RequisitesIn) -> OrganizationProfileOut:
    org = await get_organization(session, slug)
    for field, value in body.model_dump().items():
        setattr(org, field, value.strip())
    await session.commit()
    return profile_out(org)


def report_number(report: RepairReport) -> str:
    return f"SN-{report.issue_id:06d}"


def round2(value: float) -> float:
    return round(value + 1e-9, 2)


def warranty_end(report: RepairReport) -> datetime | None:
    if report.warranty_months <= 0:
        return None
    return datetime.now(timezone.utc) + timedelta(days=round(report.warranty_months * 30.44))


def report_out(report: RepairReport, issue: Issue) -> RepairReportOut:
    items = [
        ReportItemOut(
            number=index,
            name=item.get("name", ""),
            unit=item.get("unit", ""),
            quantity=item.get("quantity", 0),
            price=item.get("price", 0),
            cost=round2(item.get("quantity", 0) * item.get("price", 0)),
        )
        for index, item in enumerate(report.items or [], start=1)
    ]
    subtotal = round2(sum(item.cost for item in items))
    vat = round2(subtotal * report.vat_rate / 100)
    customer = RequisitesIn(**{field: (report.customer or {}).get(field, "") for field in REQUISITE_FIELDS})
    return RepairReportOut(
        id=report.id,
        number=report_number(report),
        status=report.status,
        issue_id=issue.id,
        issue_title=issue.title,
        category_label=CATEGORIES.get(issue.category, CATEGORIES["other"])["name"],
        address=issue.address_hint,
        lat=issue.lat,
        lng=issue.lng,
        customer=customer,
        customer_name=(report.customer or {}).get("name", ""),
        contractor_name=report.contractor_name,
        contractor_bin=report.contractor_bin,
        contract_number=report.contract_number,
        contract_date=report.contract_date,
        period_from=report.period_from,
        period_to=report.period_to,
        items=items,
        subtotal=subtotal,
        vat_rate=report.vat_rate,
        vat=vat,
        total=round2(subtotal + vat),
        ai_text=report.ai_text,
        before_photo_url=media_url(issue.photo_id),
        after_photo_url=media_url(issue.after_photo_id if report.status != "pending" else report.after_photo_id),
        fix_verified=issue.fix_verified if report.status != "pending" else report.fix_verified,
        fix_comment=issue.fix_comment if report.status != "pending" else report.fix_comment,
        citizen_feedback=issue.citizen_feedback,
        reports_count=issue.reports_count + issue.confirmations_count,
        reported_at=issue.created_at,
        resolved_at=issue.resolved_at,
        warranty_until=issue.warranty_until if report.status != "pending" else warranty_end(report),
        warranty_months=report.warranty_months,
        note=report.note,
        created_at=report.created_at,
        signed_at=report.signed_at,
    )


def build_report(
    issue: Issue,
    organization: Organization,
    verification: ai.FixVerification | None,
    contractor_bin: str = "",
    contract_number: str = "",
    contract_date: str = "",
) -> RepairReport:
    started = next((event.created_at for event in issue.events if event.status == "in_progress"), None)
    items = [
        {"name": item.name, "unit": item.unit, "quantity": round(item.quantity, 2), "price": 0}
        for item in (verification.work_items if verification else [])
    ] or [{"name": issue.title, "unit": "дана", "quantity": 1, "price": 0}]
    text = verification.report_text if verification and verification.report_text else (
        f"«{issue.title}» мәселесі бойынша жөндеу жұмыстары орындалды. "
        "Жұмысқа дейінгі және кейінгі суреттер қоса беріледі."
    )
    return RepairReport(
        issue_id=issue.id,
        status="draft",
        customer={"name": organization.name, **requisites(organization)},
        contractor_name=issue.contractor or "",
        contractor_bin=contractor_bin,
        contract_number=contract_number,
        contract_date=contract_date,
        period_from=started or issue.created_at,
        period_to=issue.resolved_at or datetime.now(timezone.utc),
        items=items,
        ai_text=text,
    )


async def find_report(session: AsyncSession, issue_id: int) -> RepairReport:
    report = await session.scalar(select(RepairReport).where(RepairReport.issue_id == issue_id))
    if report is None:
        raise HTTPException(status_code=404, detail="Есеп табылмады")
    return report


async def get_report(session: AsyncSession, issue_id: int) -> RepairReportOut:
    report = await find_report(session, issue_id)
    if report.status == "pending":
        raise HTTPException(status_code=404, detail="Есеп табылмады")
    return report_out(report, await get_issue(session, issue_id))


async def get_owned_report(session: AsyncSession, slug: str, issue_id: int) -> RepairReportOut:
    report, issue = await owned_report(session, slug, issue_id)
    return report_out(report, issue)


async def owned_report(session: AsyncSession, slug: str, issue_id: int) -> tuple[RepairReport, Issue]:
    issue = await get_issue(session, issue_id)
    if issue.organization is None or issue.organization.slug != slug:
        raise HTTPException(status_code=403, detail="Бұл есеп басқа мекемеге тиесілі")
    return await find_report(session, issue_id), issue


async def update_report(session: AsyncSession, slug: str, issue_id: int, body: ReportUpdateIn) -> RepairReportOut:
    report, issue = await owned_report(session, slug, issue_id)
    if report.status == "signed":
        raise HTTPException(status_code=409, detail="Есепке қол қойылған, өзгертуге болмайды")
    data = body.model_dump(exclude_none=True)
    if "items" in data:
        report.items = [{**item, "name": item["name"].strip(), "unit": item["unit"].strip()} for item in data.pop("items")]
    for field, value in data.items():
        setattr(report, field, value.strip() if isinstance(value, str) else value)
    if report.status == "draft" and report.contractor_name and report.contractor_name != issue.contractor:
        issue.contractor = report.contractor_name
    await session.commit()
    return report_out(report, await get_issue(session, issue_id))


async def refresh_customer(session: AsyncSession, slug: str, issue_id: int) -> RepairReportOut:
    report, issue = await owned_report(session, slug, issue_id)
    if report.status == "signed":
        raise HTTPException(status_code=409, detail="Есепке қол қойылған, өзгертуге болмайды")
    organization = await get_organization(session, slug)
    report.customer = {"name": organization.name, **requisites(organization)}
    await session.commit()
    return report_out(report, issue)


async def sign_report(session: AsyncSession, slug: str, issue_id: int) -> RepairReportOut:
    report, issue = await owned_report(session, slug, issue_id)
    if report.status == "signed":
        raise HTTPException(status_code=409, detail="Есепке қол қойылған")
    if report.status == "pending":
        raise HTTPException(status_code=409, detail="Алдымен есепті жіберіңіз")
    customer = report.customer or {}
    missing = [field for field in REQUIRED_FIELDS if not customer.get(field)]
    if missing:
        raise HTTPException(status_code=422, detail="Мекеме реквизиттері толық емес")
    if not report.contractor_name:
        raise HTTPException(status_code=422, detail="Мердігер көрсетілмеген")
    if not report.items:
        raise HTTPException(status_code=422, detail="Жұмыстар тізімі бос")
    report.status = "signed"
    report.signed_at = datetime.now(timezone.utc)
    await session.commit()
    return report_out(report, issue)


async def create_for_issue(
    session: AsyncSession,
    issue_id: int,
    verification: ai.FixVerification | None,
    contractor_bin: str = "",
    contract_number: str = "",
    contract_date: str = "",
) -> None:
    issue = await get_issue(session, issue_id)
    if issue.organization is None:
        return
    existing = await session.scalar(select(RepairReport).where(RepairReport.issue_id == issue_id))
    if existing is not None:
        if existing.status == "signed":
            return
        await session.delete(existing)
        await session.flush()
    session.add(build_report(issue, issue.organization, verification, contractor_bin, contract_number, contract_date))
    await session.commit()


async def list_reports(session: AsyncSession, slug: str) -> list[RepairReportOut]:
    organization = await get_organization(session, slug)
    rows = await session.scalars(
        select(RepairReport)
        .join(Issue, Issue.id == RepairReport.issue_id)
        .where(Issue.organization_id == organization.id, RepairReport.status != "pending")
        .order_by(RepairReport.created_at.desc())
    )
    return [report_out(report, await get_issue(session, report.issue_id)) for report in rows]


async def prepare_report(
    session: AsyncSession,
    slug: str,
    issue_id: int,
    after_photo: UploadFile,
    note: str,
    contractor: str,
    warranty_months: int,
    contractor_bin: str,
    contract_number: str,
    contract_date: str,
) -> tuple[bool, ai.FixVerification | None, RepairReportOut | None]:
    issue = await get_issue(session, issue_id)
    ensure_owner(issue, slug)
    if issue.status not in ("assigned", "in_progress"):
        raise HTTPException(status_code=409, detail="Бұл мәселе бойынша есеп жасауға болмайды")
    organization = await get_organization(session, slug)
    if not all(requisites(organization)[field] for field in REQUIRED_FIELDS):
        raise HTTPException(status_code=422, detail="Мекеме деректемелері толық емес")

    after = await save_photo(session, after_photo)
    before = await media_bytes(session, issue.photo_id)
    verification = await ai.verify_fix(before, after.data, issue.title, note) if settings.ai_fix_check else None
    if verification is not None and not verification.is_fixed:
        add_event(session, issue, issue.status, "ai", f"ЖИ тексерісі: мәселе әлі шешілмеген — {verification.comment}")
        await session.commit()
        return False, verification, None

    existing = await session.scalar(select(RepairReport).where(RepairReport.issue_id == issue_id))
    if existing is not None:
        if existing.status == "signed":
            raise HTTPException(status_code=409, detail="Есепке қол қойылған")
        await session.delete(existing)
        await session.flush()

    report = build_report(issue, organization, verification, contractor_bin, contract_number, contract_date)
    previous_contractor = issue.warranty_of.contractor if issue.warranty_of else None
    report.status = "pending"
    report.contractor_name = previous_contractor or contractor.strip()
    report.period_to = datetime.now(timezone.utc)
    report.after_photo_id = after.id
    report.note = note.strip()
    report.warranty_months = warranty_months
    report.fix_verified = verification.is_fixed if verification else None
    report.fix_comment = verification.comment if verification else None
    session.add(report)
    await session.commit()
    return True, verification, report_out(report, await get_issue(session, issue_id))


async def submit_report(session: AsyncSession, slug: str, issue_id: int) -> RepairReportOut:
    report, issue = await owned_report(session, slug, issue_id)
    if report.status != "pending":
        raise HTTPException(status_code=409, detail="Есеп жіберіліп қойған")
    if issue.status not in ("assigned", "in_progress") or report.after_photo_id is None:
        raise HTTPException(status_code=409, detail="Бұл мәселені қазір жабуға болмайды")
    apply_resolution(
        session,
        issue,
        report.after_photo_id,
        report.note,
        report.contractor_name,
        report.warranty_months,
        report.fix_verified,
        report.fix_comment,
    )
    report.status = "draft"
    report.period_to = issue.resolved_at
    await notify(session, issue, f"«{issue.title}» мәселесі шешілді! Расымен шешілгенін растаңыз.")
    await session.commit()
    return report_out(report, await get_issue(session, issue_id))
