from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select

from app.api.deps import Session
from app.models import Issue
from app.schemas import AssignIn, IssueDetail, IssueOut, ModerationSummaryOut, RejectIn, RemarkAnswerIn, RemarkOut
from app.services import issues as service
from app.services import remarks
from app.services.auth import require_moderator

router = APIRouter(prefix="/moderation", tags=["moderator"], dependencies=[Depends(require_moderator)])


@router.get("/issues", response_model=list[IssueOut])
async def queue(
    session: Session,
    status: Annotated[list[str] | None, Query()] = None,
    category: str | None = None,
    warranty: bool | None = None,
    flagged: bool | None = None,
    disputed: bool | None = None,
) -> list[IssueOut]:
    result = await service.list_issues(
        session,
        statuses=status or ["new"],
        category=category,
        include_flagged=True,
        warranty=warranty,
        flagged=flagged,
        disputed=disputed,
    )
    return [service.issue_out(issue) for issue in sorted(result, key=service.priority, reverse=True)]


@router.post("/issues/{issue_id}/assign", response_model=IssueDetail)
async def assign(issue_id: int, body: AssignIn, session: Session) -> IssueDetail:
    issue = await service.assign(session, issue_id, body.organization_slug, body.category, body.severity, body.note)
    return service.issue_detail(issue)


@router.post("/issues/{issue_id}/reject", response_model=IssueDetail)
async def reject(issue_id: int, body: RejectIn, session: Session) -> IssueDetail:
    return service.issue_detail(await service.reject(session, issue_id, body.reason))


@router.get("/summary", response_model=ModerationSummaryOut)
async def summary(session: Session) -> ModerationSummaryOut:
    is_new = Issue.status == "new"
    row = (
        await session.execute(
            select(
                func.count().filter(is_new),
                func.count().filter(is_new, Issue.ai_flagged.is_(True)),
                func.count().filter(is_new, Issue.warranty_of_id.is_not(None)),
                func.count().filter(is_new, Issue.ai_status == "failed"),
                func.count().filter(Issue.status == "assigned", Issue.citizen_feedback == "disputed"),
                func.count().filter(Issue.status == "assigned"),
                func.count().filter(Issue.status == "in_progress"),
            )
        )
    ).one()
    return ModerationSummaryOut(
        new=row[0],
        flagged=row[1],
        warranty=row[2],
        ai_failed=row[3],
        disputed=row[4],
        assigned=row[5],
        in_progress=row[6],
        remarks=await remarks.count_remarks(session, "moderator"),
    )


@router.get("/remarks", response_model=list[RemarkOut])
async def list_remarks(
    session: Session, status: Annotated[str | None, Query(pattern=r"^(open|answered|closed)$")] = None
) -> list[RemarkOut]:
    return await remarks.list_remarks(session, target="moderator", status=status)


@router.post("/remarks/{remark_id}/answer", response_model=RemarkOut)
async def answer_remark(remark_id: int, body: RemarkAnswerIn, session: Session) -> RemarkOut:
    return await remarks.answer_remark(session, remark_id, body.text, "moderator")
