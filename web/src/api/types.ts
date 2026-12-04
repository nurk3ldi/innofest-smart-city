export type Severity = 'low' | 'medium' | 'high'

export type Status = 'new' | 'assigned' | 'in_progress' | 'resolved' | 'rejected'

export interface Organization {
  id: number
  slug: string
  name: string
  description: string
  color: string
}

export interface IssueEvent {
  status: Status
  status_label: string
  actor: 'citizen' | 'ai' | 'moderator' | 'organization'
  note: string
  created_at: string
}

export interface MediaFile {
  url: string
  kind: 'photo' | 'video'
}

export interface IssueReport {
  id: number
  text: string
  photo_url: string | null
  video_url: string | null
  media: MediaFile[]
  lat: number
  lng: number
  created_at: string
}

export interface Issue {
  id: number
  status: Status
  status_label: string
  category: string
  category_label: string
  severity: Severity
  severity_label: string
  title: string
  summary: string
  lat: number
  lng: number
  address: string
  photo_url: string | null
  after_photo_url: string | null
  organization: Organization | null
  reports_count: number
  confirmations_count: number
  priority: number
  ai_flagged: boolean
  ai_status: 'done' | 'failed' | 'pending'
  citizen_feedback: 'confirmed' | 'disputed' | null
  warranty_case: boolean
  contractor: string | null
  warranty_until: string | null
  created_at: string
  updated_at: string
  resolved_at: string | null
}

export interface WarrantyCase {
  previous_issue_id: number
  previous_title: string
  fixed_at: string | null
  contractor: string | null
  warranty_until: string | null
  before_photo_url: string | null
  after_photo_url: string | null
  ai_confirmed: boolean | null
  ai_comment: string | null
}

export interface IssueDetail extends Issue {
  formal_text: string
  video_url: string | null
  suggested_organization: Organization | null
  ai_confidence: number | null
  ai_flag_reason: string | null
  rejection_reason: string | null
  resolution_note: string | null
  fix_verified: boolean | null
  fix_comment: string | null
  warranty: WarrantyCase | null
  events: IssueEvent[]
  reports: IssueReport[]
  media: MediaFile[]
}

export interface SubmitResult {
  issue: IssueDetail
  merged: boolean
  ai_available: boolean
}

export interface AppNotification {
  id: number
  issue_id: number
  message: string
  is_read: boolean
  created_at: string
}

export interface CityBrief {
  available: boolean
  text: string
  open: number
  resolved: number
  avg_resolution_hours: number | null
  generated_at: string | null
}

export type StaffRole = 'moderator' | 'organization' | 'akimat' | 'admin'

export interface Me {
  id: number
  email: string
  full_name: string
  role: StaffRole
  organization: Organization | null
  is_demo: boolean
  avatar_url: string | null
  reporter_id?: string | null
}

export interface CitizenMe extends Omit<Me, 'role'> {
  role: 'citizen'
}

export interface CitizenAuth {
  token: string
  user: CitizenMe
  merged: number
}

export interface DemoAccount {
  role: 'moderator' | 'organization' | 'akimat' | 'admin'
  label: string
  organization: Organization | null
}

export interface ModerationSummary {
  new: number
  flagged: number
  warranty: number
  ai_failed: number
  disputed: number
  assigned: number
  in_progress: number
  remarks: number
}

export interface MetaCategory {
  code: string
  name: string
  organization_slug: string
}

export interface MetaLabel {
  code: string
  name: string
}

export interface Meta {
  categories: MetaCategory[]
  severities: MetaLabel[]
  statuses: MetaLabel[]
  organizations: Organization[]
}

export interface ModerationQuery {
  status?: string[]
  warranty?: boolean
  flagged?: boolean
  disputed?: boolean
}

export interface CountItem {
  code: string
  name: string
  count: number
}

export interface CityStats {
  total: number
  open: number
  resolved: number
  rejected: number
  flagged: number
  avg_resolution_hours: number | null
  by_status: CountItem[]
  by_category: CountItem[]
  by_organization: CountItem[]
}

export interface ContractorStat {
  contractor: string
  fixed: number
  returned: number
  return_rate: number
  active_warranties: number
}

export interface ResolveInput {
  afterPhoto: Blob
  note: string
  contractor: string
  warrantyMonths: number
  contractorBin: string
  contractNumber: string
  contractDate: string
}

export interface ResolveResult {
  issue: IssueDetail
  accepted: boolean
  verification: { is_fixed: boolean; confidence: number; comment: string } | null
  report_available: boolean
}

export interface StaffNotification {
  id: number
  issue_id: number
  message: string
  created_at: string
  is_read: boolean
}

export interface StaffNotifications {
  unread: number
  items: StaffNotification[]
}

export interface Requisites {
  legal_name: string
  bin: string
  address: string
  head_position: string
  head_name: string
  phone: string
}

export interface OrganizationProfile extends Requisites {
  slug: string
  name: string
  complete: boolean
}

export interface ReportItem {
  number: number
  name: string
  unit: string
  quantity: number
  price: number
  cost: number
}

export interface RepairReport {
  id: number
  number: string
  status: 'pending' | 'draft' | 'signed'
  issue_id: number
  issue_title: string
  category_label: string
  address: string
  lat: number
  lng: number
  customer: Requisites
  customer_name: string
  contractor_name: string
  contractor_bin: string
  contract_number: string
  contract_date: string
  period_from: string
  period_to: string
  items: ReportItem[]
  subtotal: number
  vat_rate: number
  vat: number
  total: number
  ai_text: string
  before_photo_url: string | null
  after_photo_url: string | null
  fix_verified: boolean | null
  fix_comment: string | null
  citizen_feedback: string | null
  reports_count: number
  reported_at: string
  resolved_at: string | null
  warranty_until: string | null
  warranty_months: number
  note: string
  created_at: string
  signed_at: string | null
}

export interface PrepareInput {
  afterPhoto: Blob
  note: string
  contractor: string
  warrantyMonths: number
  contractorBin: string
  contractNumber: string
  contractDate: string
}

export interface PrepareResult {
  accepted: boolean
  verification: { is_fixed: boolean; confidence: number; comment: string } | null
  report: RepairReport | null
}

export interface ReportUpdate {
  contractor_name?: string
  contractor_bin?: string
  contract_number?: string
  contract_date?: string
  vat_rate?: number
  ai_text?: string
  items?: { name: string; unit: string; quantity: number; price: number }[]
}

export type RemarkTarget = 'moderator' | 'organization'
export type RemarkStatus = 'open' | 'answered' | 'closed'

export interface Remark {
  id: number
  issue_id: number
  issue_title: string
  issue_status: Status
  issue_status_label: string
  target: RemarkTarget
  organization: Organization | null
  text: string
  status: RemarkStatus
  response: string
  author_name: string
  created_at: string
  answered_at: string | null
  closed_at: string | null
}

export interface AkimatOrganizationStat {
  slug: string
  name: string
  color: string
  assigned: number
  in_progress: number
  resolved: number
  overdue: number
  disputed: number
  not_verified: number
  avg_resolution_hours: number | null
  open_remarks: number
}

export interface AkimatOverview {
  totals: {
    total: number
    open: number
    resolved: number
    rejected: number
    overdue: number
    disputed: number
    warranty_cases: number
    avg_resolution_hours: number | null
    open_remarks: number
  }
  organizations: AkimatOrganizationStat[]
  moderation: {
    waiting: number
    waiting_overdue: number
    flagged: number
    assigned_total: number
    rejected: number
    avg_assign_hours: number | null
    open_remarks: number
  }
  by_category: CountItem[]
}

export interface AkimatSummary {
  overdue: number
  disputed: number
  open_remarks: number
  answered_remarks: number
}

export interface AkimatIssueQuery {
  status?: string[]
  organization?: string
  overdue?: boolean
  disputed?: boolean
}

export interface AdminUser {
  id: number
  email: string
  full_name: string
  role: StaffRole
  organization: Organization | null
  is_active: boolean
  is_demo: boolean
  created_at: string
  last_login_at: string | null
}

export interface AdminUserInput {
  email: string
  full_name: string
  role: StaffRole
  organization_slug?: string
  password: string
}

export interface AdminUserPatch {
  full_name?: string
  role?: StaffRole
  organization_slug?: string
  is_active?: boolean
}

export interface AdminOrganization {
  id: number
  slug: string
  name: string
  description: string
  color: string
  users: number
  open_issues: number
  categories: string[]
}

export interface AdminOrganizationInput {
  slug: string
  name: string
  description: string
  color: string
}

export interface CategoryRoute {
  code: string
  name: string
  organization_slug: string
}

export type AuditRole = StaffRole | 'citizen' | 'guest'

export interface AuditEntry {
  id: number
  created_at: string
  actor_name: string
  actor_role: AuditRole
  action: string
  issue_id: number | null
  detail: string
}
