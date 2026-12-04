from typing import Annotated

from fastapi import APIRouter, File, Form, Query, UploadFile

from app.api.deps import Session
from app.schemas import FeedbackIn, IssueDetail, IssueOut, RepairReportOut, ReporterIn, SubmitResult
from app.services import issues as service
from app.services import reports

router = APIRouter(tags=["citizen"])


@router.get("/issues", response_model=list[IssueOut])
async def list_issues(
    session: Session,
    include_resolved: bool = False,
    category: str | None = None,
    status: Annotated[list[str] | None, Query()] = None,
) -> list[IssueOut]:
    statuses = status or (["new", "assigned", "in_progress", "resolved"] if include_resolved else list(service.OPEN_STATUSES))
    result = await service.list_issues(session, statuses=statuses, category=category)
    return [service.issue_out(issue) for issue in result]


@router.get("/issues/{issue_id}", response_model=IssueDetail)
async def get_issue(issue_id: int, session: Session) -> IssueDetail:
    return service.issue_detail(await service.get_issue(session, issue_id))


@router.post("/issues", response_model=SubmitResult, status_code=201)
async def submit_issue(
    session: Session,
    reporter_id: Annotated[str, Form(min_length=8, max_length=64)],
    lat: Annotated[float, Form()],
    lng: Annotated[float, Form()],
    text: Annotated[str, Form(max_length=2000)] = "",
    address: Annotated[str, Form(max_length=300)] = "",
    files: Annotated[list[UploadFile] | None, File()] = None,
    photo: Annotated[UploadFile | None, File()] = None,
    video: Annotated[UploadFile | None, File()] = None,
) -> SubmitResult:
    uploads = [*(files or []), *(item for item in (photo, video) if item is not None)]
    issue, merged, ai_available = await service.submit(session, reporter_id, text, lat, lng, uploads, address)
    return SubmitResult(issue=service.issue_detail(issue), merged=merged, ai_available=ai_available)


@router.post("/issues/{issue_id}/confirm", response_model=IssueDetail)
async def confirm_issue(issue_id: int, body: ReporterIn, session: Session) -> IssueDetail:
    return service.issue_detail(await service.confirm(session, issue_id, body.reporter_id))


@router.delete("/issues/{issue_id}/confirm", response_model=IssueDetail)
async def unconfirm_issue(
    issue_id: int, session: Session, reporter_id: Annotated[str, Query(min_length=8, max_length=64)]
) -> IssueDetail:
    return service.issue_detail(await service.unconfirm(session, issue_id, reporter_id))


@router.post("/issues/{issue_id}/feedback", response_model=IssueDetail)
async def issue_feedback(issue_id: int, body: FeedbackIn, session: Session) -> IssueDetail:
    issue = await service.feedback(session, issue_id, body.reporter_id, body.fixed, body.comment)
    return service.issue_detail(issue)


@router.get("/my/issues", response_model=list[IssueOut])
async def my_issues(session: Session, reporter_id: Annotated[str, Query(min_length=8, max_length=64)]) -> list[IssueOut]:
    return [service.issue_out(issue) for issue in await service.issues_of_reporter(session, reporter_id)]


@router.get("/issues/{issue_id}/report", response_model=RepairReportOut)
async def issue_report(issue_id: int, session: Session) -> RepairReportOut:
    return await reports.get_report(session, issue_id)
