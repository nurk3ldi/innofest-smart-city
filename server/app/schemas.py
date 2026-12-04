from datetime import datetime

from pydantic import BaseModel, Field


class OrganizationOut(BaseModel):
    id: int
    slug: str
    name: str
    description: str
    color: str


class CategoryOut(BaseModel):
    code: str
    name: str
    organization_slug: str


class LabelOut(BaseModel):
    code: str
    name: str


class MetaOut(BaseModel):
    categories: list[CategoryOut]
    severities: list[LabelOut]
    statuses: list[LabelOut]
    organizations: list[OrganizationOut]


class EventOut(BaseModel):
    status: str
    status_label: str
    actor: str
    note: str
    created_at: datetime


class MediaOut(BaseModel):
    url: str
    kind: str


class ReportOut(BaseModel):
    id: int
    text: str
    photo_url: str | None
    video_url: str | None
    media: list[MediaOut]
    lat: float
    lng: float
    created_at: datetime


class IssueOut(BaseModel):
    id: int
    status: str
    status_label: str
    category: str
    category_label: str
    severity: str
    severity_label: str
    title: str
    summary: str
    lat: float
    lng: float
    address: str
    photo_url: str | None
    after_photo_url: str | None
    organization: OrganizationOut | None
    reports_count: int
    confirmations_count: int
    priority: float
    ai_flagged: bool
    warranty_case: bool
    contractor: str | None
    warranty_until: datetime | None
    created_at: datetime
    updated_at: datetime
    resolved_at: datetime | None


class WarrantyCaseOut(BaseModel):
    previous_issue_id: int
    previous_title: str
    fixed_at: datetime | None
    contractor: str | None
    warranty_until: datetime | None
    before_photo_url: str | None
    after_photo_url: str | None
    ai_confirmed: bool | None
    ai_comment: str | None


class ContractorOut(BaseModel):
    contractor: str
    fixed: int
    returned: int
    return_rate: float
    active_warranties: int


class IssueDetail(IssueOut):
    formal_text: str
    video_url: str | None
    suggested_organization: OrganizationOut | None
    ai_status: str
    ai_confidence: float | None
    ai_flag_reason: str | None
    rejection_reason: str | None
    resolution_note: str | None
    fix_verified: bool | None
    fix_comment: str | None
    citizen_feedback: str | None
    warranty: WarrantyCaseOut | None
    events: list[EventOut]
    reports: list[ReportOut]
    media: list[MediaOut]


class SubmitResult(BaseModel):
    issue: IssueDetail
    merged: bool
    ai_available: bool


class FixVerificationOut(BaseModel):
    is_fixed: bool
    confidence: float
    comment: str


class ResolveResult(BaseModel):
    issue: IssueDetail
    accepted: bool
    verification: FixVerificationOut | None


class ReporterIn(BaseModel):
    reporter_id: str = Field(min_length=8, max_length=64)


class FeedbackIn(ReporterIn):
    fixed: bool
    comment: str = Field(default="", max_length=1000)


class AssignIn(BaseModel):
    organization_slug: str
    category: str | None = None
    severity: str | None = None
    note: str = Field(default="", max_length=1000)


class RejectIn(BaseModel):
    reason: str = Field(min_length=3, max_length=1000)


class NoteIn(BaseModel):
    note: str = Field(default="", max_length=1000)


class NotificationOut(BaseModel):
    id: int
    issue_id: int
    message: str
    is_read: bool
    created_at: datetime


class CountOut(BaseModel):
    code: str
    name: str
    count: int


class StatsOut(BaseModel):
    total: int
    open: int
    resolved: int
    rejected: int
    flagged: int
    avg_resolution_hours: float | None
    by_status: list[CountOut]
    by_category: list[CountOut]
    by_organization: list[CountOut]
    top_issues: list[IssueOut]


class DigestOut(BaseModel):
    available: bool
    text: str
    top_actions: list[str]
    generated_at: datetime


class CityBriefOut(BaseModel):
    available: bool
    text: str
    open: int
    resolved: int
    avg_resolution_hours: float | None
    generated_at: datetime | None
