from typing import Annotated

from fastapi import APIRouter, Query

from app.api.deps import Session
from app.schemas import AssignIn, IssueDetail, IssueOut, RejectIn
from app.services import issues as service

router = APIRouter(prefix="/moderation", tags=["moderator"])


@router.get("/issues", response_model=list[IssueOut])
async def queue(
    session: Session,
    status: Annotated[list[str] | None, Query()] = None,
) -> list[IssueOut]:
    result = await service.list_issues(session, statuses=status or ["new"], include_flagged=True)
    return [service.issue_out(issue) for issue in sorted(result, key=service.priority, reverse=True)]


@router.post("/issues/{issue_id}/assign", response_model=IssueDetail)
async def assign(issue_id: int, body: AssignIn, session: Session) -> IssueDetail:
    issue = await service.assign(session, issue_id, body.organization_slug, body.category, body.severity, body.note)
    return service.issue_detail(issue)


@router.post("/issues/{issue_id}/reject", response_model=IssueDetail)
async def reject(issue_id: int, body: RejectIn, session: Session) -> IssueDetail:
    return service.issue_detail(await service.reject(session, issue_id, body.reason))
