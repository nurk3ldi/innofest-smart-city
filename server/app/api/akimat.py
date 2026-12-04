from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.deps import Session
from app.models import User
from app.schemas import AkimatOverviewOut, AkimatSummaryOut, IssueOut, RemarkIn, RemarkOut
from app.services import issues as service
from app.services import remarks
from app.services.auth import require_akimat

router = APIRouter(prefix="/akimat", tags=["akimat"], dependencies=[Depends(require_akimat)])

RemarkStatus = Annotated[str | None, Query(pattern=r"^(open|answered|closed)$")]


@router.get("/overview", response_model=AkimatOverviewOut)
async def overview(session: Session) -> AkimatOverviewOut:
    return await remarks.overview(session)


@router.get("/summary", response_model=AkimatSummaryOut)
async def summary(session: Session) -> AkimatSummaryOut:
    return await remarks.summary(session)


@router.get("/issues", response_model=list[IssueOut])
async def issues(
    session: Session,
    status: Annotated[list[str] | None, Query()] = None,
    organization: str | None = None,
    overdue: bool = False,
    disputed: bool = False,
) -> list[IssueOut]:
    result = await remarks.list_issues(session, status, organization, overdue, disputed)
    return [service.issue_out(issue) for issue in result]


@router.get("/remarks", response_model=list[RemarkOut])
async def list_remarks(session: Session, status: RemarkStatus = None, issue_id: int | None = None) -> list[RemarkOut]:
    return await remarks.list_remarks(session, status=status, issue_id=issue_id)


@router.post("/issues/{issue_id}/remarks", response_model=RemarkOut)
async def create_remark(
    issue_id: int, body: RemarkIn, session: Session, user: Annotated[User, Depends(require_akimat)]
) -> RemarkOut:
    return await remarks.create_remark(session, issue_id, body.target, body.text, user)


@router.post("/remarks/{remark_id}/close", response_model=RemarkOut)
async def close_remark(remark_id: int, session: Session) -> RemarkOut:
    return await remarks.close_remark(session, remark_id)
