from typing import Annotated

from fastapi import APIRouter, File, Form, Query, UploadFile

from app.api.deps import Session
from app.schemas import FixVerificationOut, IssueDetail, IssueOut, NoteIn, ResolveResult
from app.services import issues as service

router = APIRouter(prefix="/organizations/{slug}", tags=["organization"])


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
) -> ResolveResult:
    issue, accepted, verification = await service.resolve(
        session, issue_id, slug, after_photo, note, contractor, warranty_months
    )
    return ResolveResult(
        issue=service.issue_detail(issue),
        accepted=accepted,
        verification=FixVerificationOut(**verification.model_dump()) if verification else None,
    )
