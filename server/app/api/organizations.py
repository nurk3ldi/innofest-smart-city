from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile

from app.api.deps import Session
from app.schemas import (
    FixVerificationOut,
    IssueDetail,
    IssueOut,
    NoteIn,
    OrganizationProfileOut,
    PrepareReportOut,
    RemarkAnswerIn,
    RemarkOut,
    RepairReportOut,
    ReportUpdateIn,
    RequisitesIn,
    ResolveResult,
)
from app.services import issues as service
from app.services import remarks, reports
from app.services.auth import require_organization

router = APIRouter(prefix="/organizations/{slug}", tags=["organization"], dependencies=[Depends(require_organization)])


@router.get("/issues", response_model=list[IssueOut])
async def organization_issues(
    slug: str,
    session: Session,
    status: Annotated[list[str] | None, Query()] = None,
) -> list[IssueOut]:
    statuses = status or ["assigned", "in_progress", "resolved"]
    result = await service.list_issues(session, statuses=statuses, organization_slug=slug, include_flagged=True)
    return [service.issue_out(issue) for issue in sorted(result, key=service.priority, reverse=True)]


@router.post("/issues/{issue_id}/start", response_model=IssueDetail)
async def start(slug: str, issue_id: int, body: NoteIn, session: Session) -> IssueDetail:
    return service.issue_detail(await service.start(session, issue_id, slug, body.note))


@router.post("/issues/{issue_id}/resolve", response_model=ResolveResult)
async def resolve(
    slug: str,
    issue_id: int,
    session: Session,
    after_photo: Annotated[UploadFile, File()],
    note: Annotated[str, Form(max_length=1000)] = "",
    contractor: Annotated[str, Form(max_length=200)] = "",
    warranty_months: Annotated[int | None, Form(ge=0, le=120)] = None,
    contractor_bin: Annotated[str, Form(pattern=r"^(\d{12})?$")] = "",
    contract_number: Annotated[str, Form(max_length=100)] = "",
    contract_date: Annotated[str, Form(pattern=r"^(\d{4}-\d{2}-\d{2})?$")] = "",
) -> ResolveResult:
    issue, accepted, verification = await service.resolve(
        session, issue_id, slug, after_photo, note, contractor, warranty_months
    )
    if accepted:
        await reports.create_for_issue(session, issue_id, verification, contractor_bin, contract_number, contract_date)
    return ResolveResult(
        issue=service.issue_detail(issue),
        accepted=accepted,
        verification=FixVerificationOut(**verification.model_dump(include={"is_fixed", "confidence", "comment"}))
        if verification
        else None,
        report_available=accepted and issue.organization is not None,
    )


@router.get("/profile", response_model=OrganizationProfileOut)
async def profile(slug: str, session: Session) -> OrganizationProfileOut:
    return await reports.get_profile(session, slug)


@router.put("/profile", response_model=OrganizationProfileOut)
async def update_profile(slug: str, body: RequisitesIn, session: Session) -> OrganizationProfileOut:
    return await reports.update_profile(session, slug, body)


@router.get("/reports", response_model=list[RepairReportOut])
async def organization_reports(slug: str, session: Session) -> list[RepairReportOut]:
    return await reports.list_reports(session, slug)


@router.put("/issues/{issue_id}/report", response_model=RepairReportOut)
async def update_report(slug: str, issue_id: int, body: ReportUpdateIn, session: Session) -> RepairReportOut:
    return await reports.update_report(session, slug, issue_id, body)


@router.post("/issues/{issue_id}/report/refresh-requisites", response_model=RepairReportOut)
async def refresh_requisites(slug: str, issue_id: int, session: Session) -> RepairReportOut:
    return await reports.refresh_customer(session, slug, issue_id)


@router.post("/issues/{issue_id}/report/prepare", response_model=PrepareReportOut)
async def prepare_report(
    slug: str,
    issue_id: int,
    session: Session,
    after_photo: Annotated[UploadFile, File()],
    note: Annotated[str, Form(max_length=1000)] = "",
    contractor: Annotated[str, Form(max_length=200)] = "",
    warranty_months: Annotated[int, Form(ge=0, le=120)] = 36,
    contractor_bin: Annotated[str, Form(pattern=r"^(\d{12})?$")] = "",
    contract_number: Annotated[str, Form(max_length=100)] = "",
    contract_date: Annotated[str, Form(pattern=r"^(\d{4}-\d{2}-\d{2})?$")] = "",
) -> PrepareReportOut:
    accepted, verification, report = await reports.prepare_report(
        session, slug, issue_id, after_photo, note, contractor, warranty_months, contractor_bin, contract_number, contract_date
    )
    return PrepareReportOut(
        accepted=accepted,
        verification=FixVerificationOut(**verification.model_dump(include={"is_fixed", "confidence", "comment"}))
        if verification
        else None,
        report=report,
    )


@router.get("/issues/{issue_id}/report", response_model=RepairReportOut)
async def owned_report(slug: str, issue_id: int, session: Session) -> RepairReportOut:
    return await reports.get_owned_report(session, slug, issue_id)


@router.post("/issues/{issue_id}/report/submit", response_model=RepairReportOut)
async def submit_report(slug: str, issue_id: int, session: Session) -> RepairReportOut:
    return await reports.submit_report(session, slug, issue_id)


@router.post("/issues/{issue_id}/report/sign", response_model=RepairReportOut)
async def sign_report(slug: str, issue_id: int, session: Session) -> RepairReportOut:
    return await reports.sign_report(session, slug, issue_id)


@router.get("/remarks", response_model=list[RemarkOut])
async def list_remarks(
    slug: str, session: Session, status: Annotated[str | None, Query(pattern=r"^(open|answered|closed)$")] = None
) -> list[RemarkOut]:
    organization = await service.get_organization(session, slug)
    return await remarks.list_remarks(session, target="organization", organization_id=organization.id, status=status)


@router.post("/remarks/{remark_id}/answer", response_model=RemarkOut)
async def answer_remark(slug: str, remark_id: int, body: RemarkAnswerIn, session: Session) -> RemarkOut:
    organization = await service.get_organization(session, slug)
    return await remarks.answer_remark(session, remark_id, body.text, "organization", organization.id)
