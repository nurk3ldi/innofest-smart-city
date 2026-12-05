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
    ai_status: str
    citizen_feedback: str | None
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
    ai_confidence: float | None
    ai_flag_reason: str | None
    rejection_reason: str | None
    resolution_note: str | None
    fix_verified: bool | None
    fix_comment: str | None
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
    report_available: bool = False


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


class RequisitesIn(BaseModel):
    legal_name: str = Field(default="", max_length=300)
    bin: str = Field(default="", pattern=r"^(\d{12})?$")
    address: str = Field(default="", max_length=300)
    head_position: str = Field(default="", max_length=200)
    head_name: str = Field(default="", max_length=200)
    phone: str = Field(default="", max_length=50)


class OrganizationProfileOut(RequisitesIn):
    slug: str
    name: str
    complete: bool


class ReportItem(BaseModel):
    name: str = Field(min_length=1, max_length=300)
    unit: str = Field(default="", max_length=20)
    quantity: float = Field(default=0, ge=0)
    price: float = Field(default=0, ge=0)


class ReportItemOut(ReportItem):
    number: int
    cost: float


class ReportUpdateIn(BaseModel):
    contractor_name: str | None = Field(default=None, max_length=300)
    contractor_bin: str | None = Field(default=None, pattern=r"^(\d{12})?$")
    contract_number: str | None = Field(default=None, max_length=100)
    contract_date: str | None = Field(default=None, pattern=r"^(\d{4}-\d{2}-\d{2})?$")
    period_from: datetime | None = None
    period_to: datetime | None = None
    vat_rate: float | None = Field(default=None, ge=0, le=100)
    ai_text: str | None = Field(default=None, max_length=4000)
    items: list[ReportItem] | None = Field(default=None, max_length=50)


class RepairReportOut(BaseModel):
    id: int
    number: str
    status: str
    issue_id: int
    issue_title: str
    category_label: str
    address: str
    lat: float
    lng: float
    customer: RequisitesIn
    customer_name: str
    contractor_name: str
    contractor_bin: str
    contract_number: str
    contract_date: str
    period_from: datetime
    period_to: datetime
    items: list[ReportItemOut]
    subtotal: float
    vat_rate: float
    vat: float
    total: float
    ai_text: str
    before_photo_url: str | None
    after_photo_url: str | None
    fix_verified: bool | None
    fix_comment: str | None
    citizen_feedback: str | None
    reports_count: int
    reported_at: datetime
    resolved_at: datetime | None
    warranty_until: datetime | None
    warranty_months: int
    note: str
    created_at: datetime
    signed_at: datetime | None


class PrepareReportOut(BaseModel):
    accepted: bool
    verification: FixVerificationOut | None
    report: RepairReportOut | None


class ModerationSummaryOut(BaseModel):
    new: int
    flagged: int
    warranty: int
    ai_failed: int
    disputed: int
    assigned: int
    in_progress: int
    remarks: int = 0


class RemarkIn(BaseModel):
    target: str = Field(pattern=r"^(moderator|organization)$")
    text: str = Field(min_length=3, max_length=1000)


class RemarkAnswerIn(BaseModel):
    text: str = Field(min_length=2, max_length=1000)


class RemarkOut(BaseModel):
    id: int
    issue_id: int
    issue_title: str
    issue_status: str
    issue_status_label: str
    target: str
    organization: OrganizationOut | None
    text: str
    status: str
    response: str
    author_name: str
    created_at: datetime
    answered_at: datetime | None
    closed_at: datetime | None


class AkimatTotalsOut(BaseModel):
    total: int
    open: int
    resolved: int
    rejected: int
    overdue: int
    disputed: int
    warranty_cases: int
    avg_resolution_hours: float | None
    open_remarks: int


class AkimatOrganizationOut(BaseModel):
    slug: str
    name: str
    color: str
    assigned: int
    in_progress: int
    resolved: int
    overdue: int
    disputed: int
    not_verified: int
    avg_resolution_hours: float | None
    open_remarks: int


class AkimatModerationOut(BaseModel):
    waiting: int
    waiting_overdue: int
    flagged: int
    assigned_total: int
    rejected: int
    avg_assign_hours: float | None
    open_remarks: int


class AkimatOverviewOut(BaseModel):
    totals: AkimatTotalsOut
    organizations: list[AkimatOrganizationOut]
    moderation: AkimatModerationOut
    by_category: list[CountOut]


class AkimatSummaryOut(BaseModel):
    overdue: int
    disputed: int
    open_remarks: int
    answered_remarks: int


class LoginIn(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=200)


class DemoLoginIn(BaseModel):
    role: str = Field(pattern=r"^(moderator|organization|akimat|admin)$")
    organization_slug: str | None = None


class MeOut(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    organization: OrganizationOut | None
    is_demo: bool
    avatar_url: str | None = None
    reporter_id: str | None = None


class CitizenRegisterIn(BaseModel):
    full_name: str = Field(min_length=2, max_length=200)
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=8, max_length=200)
    reporter_id: str | None = Field(default=None, min_length=8, max_length=64)


class CitizenLoginIn(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=200)
    reporter_id: str | None = Field(default=None, min_length=8, max_length=64)


class PasswordForgotIn(BaseModel):
    email: str = Field(min_length=3, max_length=254)


class PasswordResetIn(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    code: str = Field(pattern=r"^\d{6}$")
    password: str = Field(min_length=8, max_length=200)


class CitizenAuthOut(BaseModel):
    token: str
    user: MeOut
    merged: int = 0


class StaffNotificationOut(BaseModel):
    id: int
    issue_id: int
    message: str
    created_at: datetime
    is_read: bool


class StaffNotificationsOut(BaseModel):
    unread: int
    items: list[StaffNotificationOut]


class DemoAccountOut(BaseModel):
    role: str
    label: str
    organization: OrganizationOut | None


class AdminUserOut(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    organization: OrganizationOut | None
    is_active: bool
    is_demo: bool
    created_at: datetime
    last_login_at: datetime | None


class AdminUserIn(BaseModel):
    email: str = Field(min_length=5, max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    full_name: str = Field(min_length=2, max_length=200)
    role: str = Field(pattern=r"^(admin|akimat|moderator|organization)$")
    organization_slug: str | None = None
    password: str = Field(min_length=8, max_length=128)


class AdminUserPatch(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=200)
    role: str | None = Field(default=None, pattern=r"^(admin|akimat|moderator|organization)$")
    organization_slug: str | None = None
    is_active: bool | None = None


class PasswordIn(BaseModel):
    password: str = Field(min_length=8, max_length=128)


class AdminOrganizationOut(BaseModel):
    id: int
    slug: str
    name: str
    description: str
    color: str
    users: int
    open_issues: int
    categories: list[str]


class AdminOrganizationIn(BaseModel):
    slug: str = Field(pattern=r"^[a-z][a-z0-9_]{1,39}$")
    name: str = Field(min_length=2, max_length=200)
    description: str = Field(default="", max_length=500)
    color: str = Field(default="#475569", pattern=r"^#[0-9a-fA-F]{6}$")


class AdminOrganizationPatch(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=500)
    color: str | None = Field(default=None, pattern=r"^#[0-9a-fA-F]{6}$")


class CategoryRouteIn(BaseModel):
    organization_slug: str


class AuditOut(BaseModel):
    id: int
    created_at: datetime
    actor_name: str
    actor_role: str
    action: str
    issue_id: int | None
    detail: str


class ResetOut(BaseModel):
    issues: int
