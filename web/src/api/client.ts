import type {
  AdminOrganization,
  AdminOrganizationInput,
  AdminUser,
  AdminUserInput,
  AdminUserPatch,
  AuditEntry,
  AuditRole,
  CitizenAuth,
  CitizenMe,
  CategoryRoute,
  AkimatIssueQuery,
  AkimatOverview,
  AkimatSummary,
  AppNotification,
  CityBrief,
  CityStats,
  ContractorStat,
  DemoAccount,
  Issue,
  IssueDetail,
  Me,
  Meta,
  ModerationQuery,
  ModerationSummary,
  Remark,
  RemarkStatus,
  RemarkTarget,
  ResolveInput,
  ResolveResult,
  StaffNotifications,
  OrganizationProfile,
  PrepareInput,
  PrepareResult,
  RepairReport,
  Requisites,
  ReportUpdate,
  SubmitResult,
} from './types'

const API_URL = import.meta.env.VITE_API_URL ?? ''

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, { credentials: 'include', ...init })
  } catch {
    throw new ApiError(0, 'Интернет байланысы жоқ')
  }
  if (!response.ok) {
    let message = 'Қате орын алды, қайталап көріңіз'
    try {
      const body = await response.json()
      if (typeof body?.detail === 'string') message = body.detail
    } catch {
      message = `Сервер қатесі (${response.status})`
    }
    throw new ApiError(response.status, message)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export interface SubmitIssueInput {
  reporterId: string
  lat: number
  lng: number
  text: string
  address?: string
  files: { blob: Blob; name: string }[]
}

export const api = {
  me: () => request<Me>('/api/v1/auth/me'),
  demoAccounts: () => request<DemoAccount[]>('/api/v1/auth/demo-accounts'),
  login: (email: string, password: string) =>
    request<Me>('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }),
  demoLogin: (role: DemoAccount['role'], organizationSlug?: string) =>
    request<Me>('/api/v1/auth/demo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, organization_slug: organizationSlug ?? null }),
    }),
  meta: () => request<Meta>('/api/v1/meta'),
  moderationIssues: (query: ModerationQuery) => {
    const params = new URLSearchParams()
    for (const status of query.status ?? []) params.append('status', status)
    if (query.warranty !== undefined) params.set('warranty', String(query.warranty))
    if (query.flagged !== undefined) params.set('flagged', String(query.flagged))
    if (query.disputed !== undefined) params.set('disputed', String(query.disputed))
    return request<Issue[]>(`/api/v1/moderation/issues?${params}`)
  },
  assign: (id: number, body: { organization_slug: string; category?: string; severity?: string; note?: string }) =>
    request<IssueDetail>(`/api/v1/moderation/issues/${id}/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  reject: (id: number, reason: string) =>
    request<IssueDetail>(`/api/v1/moderation/issues/${id}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    }),
  startWork: (slug: string, id: number) =>
    request<IssueDetail>(`/api/v1/organizations/${slug}/issues/${id}/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    }),
  resolveIssue: (slug: string, id: number, input: ResolveInput) => {
    const form = new FormData()
    form.append('after_photo', input.afterPhoto, 'after.jpg')
    if (input.note.trim()) form.set('note', input.note.trim())
    if (input.contractor.trim()) form.set('contractor', input.contractor.trim())
    form.set('warranty_months', String(input.warrantyMonths))
    if (input.contractorBin.trim()) form.set('contractor_bin', input.contractorBin.trim())
    if (input.contractNumber.trim()) form.set('contract_number', input.contractNumber.trim())
    if (input.contractDate) form.set('contract_date', input.contractDate)
    return request<ResolveResult>(`/api/v1/organizations/${slug}/issues/${id}/resolve`, { method: 'POST', body: form })
  },
  profile: (slug: string) => request<OrganizationProfile>(`/api/v1/organizations/${slug}/profile`),
  saveProfile: (slug: string, body: Requisites) =>
    request<OrganizationProfile>(`/api/v1/organizations/${slug}/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  prepareReport: (slug: string, id: number, input: PrepareInput) => {
    const form = new FormData()
    form.append('after_photo', input.afterPhoto, 'after.jpg')
    if (input.note.trim()) form.set('note', input.note.trim())
    if (input.contractor.trim()) form.set('contractor', input.contractor.trim())
    form.set('warranty_months', String(input.warrantyMonths))
    if (input.contractorBin.trim()) form.set('contractor_bin', input.contractorBin.trim())
    if (input.contractNumber.trim()) form.set('contract_number', input.contractNumber.trim())
    if (input.contractDate) form.set('contract_date', input.contractDate)
    return request<PrepareResult>(`/api/v1/organizations/${slug}/issues/${id}/report/prepare`, {
      method: 'POST',
      body: form,
    })
  },
  ownedReport: (slug: string, id: number) =>
    request<RepairReport>(`/api/v1/organizations/${slug}/issues/${id}/report`),
  publicReport: (id: number) => request<RepairReport>(`/api/v1/issues/${id}/report`),
  organizationReports: (slug: string) => request<RepairReport[]>(`/api/v1/organizations/${slug}/reports`),
  updateReport: (slug: string, id: number, body: ReportUpdate) =>
    request<RepairReport>(`/api/v1/organizations/${slug}/issues/${id}/report`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  refreshRequisites: (slug: string, id: number) =>
    request<RepairReport>(`/api/v1/organizations/${slug}/issues/${id}/report/refresh-requisites`, { method: 'POST' }),
  submitReport: (slug: string, id: number) =>
    request<RepairReport>(`/api/v1/organizations/${slug}/issues/${id}/report/submit`, { method: 'POST' }),
  signReport: (slug: string, id: number) =>
    request<RepairReport>(`/api/v1/organizations/${slug}/issues/${id}/report/sign`, { method: 'POST' }),
  organizationIssues: (slug: string) => request<Issue[]>(`/api/v1/organizations/${slug}/issues`),
  uploadAvatar: (photo: Blob) => {
    const form = new FormData()
    form.append('photo', photo, 'avatar.jpg')
    return request<Me>('/api/v1/auth/avatar', { method: 'PUT', body: form })
  },
  removeAvatar: () => request<Me>('/api/v1/auth/avatar', { method: 'DELETE' }),
  staffNotifications: () => request<StaffNotifications>('/api/v1/auth/notifications'),
  readStaffNotifications: () => request<void>('/api/v1/auth/notifications/read', { method: 'POST' }),
  moderationSummary: () => request<ModerationSummary>('/api/v1/moderation/summary'),
  adminUsers: () => request<AdminUser[]>('/api/v1/admin/users'),
  createUser: (body: AdminUserInput) =>
    request<AdminUser>('/api/v1/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  updateUser: (id: number, body: AdminUserPatch) =>
    request<AdminUser>(`/api/v1/admin/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  setUserPassword: (id: number, password: string) =>
    request<void>(`/api/v1/admin/users/${id}/password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    }),
  adminOrganizations: () => request<AdminOrganization[]>('/api/v1/admin/organizations'),
  createOrganization: (body: AdminOrganizationInput) =>
    request<AdminOrganization>('/api/v1/admin/organizations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  updateOrganization: (slug: string, body: Partial<Omit<AdminOrganizationInput, 'slug'>>) =>
    request<AdminOrganization>(`/api/v1/admin/organizations/${slug}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  categoryRoutes: () => request<CategoryRoute[]>('/api/v1/admin/categories'),
  setCategoryRoute: (code: string, organizationSlug: string) =>
    request<CategoryRoute>(`/api/v1/admin/categories/${code}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ organization_slug: organizationSlug }),
    }),
  auditLog: (query: { role?: AuditRole; q?: string; beforeId?: number }) => {
    const params = new URLSearchParams({ limit: '100' })
    if (query.role) params.set('role', query.role)
    if (query.q?.trim()) params.set('q', query.q.trim())
    if (query.beforeId) params.set('before_id', String(query.beforeId))
    return request<AuditEntry[]>(`/api/v1/admin/audit?${params}`)
  },
  resetDemo: () => request<{ issues: number }>('/api/v1/admin/demo/reset', { method: 'POST' }),
  akimatOverview: () => request<AkimatOverview>('/api/v1/akimat/overview'),
  akimatSummary: () => request<AkimatSummary>('/api/v1/akimat/summary'),
  akimatIssues: (query: AkimatIssueQuery) => {
    const params = new URLSearchParams()
    for (const status of query.status ?? []) params.append('status', status)
    if (query.organization) params.set('organization', query.organization)
    if (query.overdue) params.set('overdue', 'true')
    if (query.disputed) params.set('disputed', 'true')
    return request<Issue[]>(`/api/v1/akimat/issues?${params}`)
  },
  akimatRemarks: (query: { status?: RemarkStatus; issueId?: number } = {}) => {
    const params = new URLSearchParams()
    if (query.status) params.set('status', query.status)
    if (query.issueId) params.set('issue_id', String(query.issueId))
    return request<Remark[]>(`/api/v1/akimat/remarks?${params}`)
  },
  createRemark: (issueId: number, target: RemarkTarget, text: string) =>
    request<Remark>(`/api/v1/akimat/issues/${issueId}/remarks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target, text }),
    }),
  closeRemark: (id: number) => request<Remark>(`/api/v1/akimat/remarks/${id}/close`, { method: 'POST' }),
  staffRemarks: (scope: { organization?: string }, status?: RemarkStatus) => {
    const base = scope.organization ? `/api/v1/organizations/${scope.organization}` : '/api/v1/moderation'
    return request<Remark[]>(`${base}/remarks${status ? `?status=${status}` : ''}`)
  },
  answerRemark: (scope: { organization?: string }, id: number, text: string) => {
    const base = scope.organization ? `/api/v1/organizations/${scope.organization}` : '/api/v1/moderation'
    return request<Remark>(`${base}/remarks/${id}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    })
  },
  logout: () => request<void>('/api/v1/auth/logout', { method: 'POST' }),
  passwordForgot: (email: string) =>
    request<{ detail: string }>('/api/v1/auth/password/forgot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    }),
  passwordReset: (email: string, code: string, password: string) =>
    request<void>('/api/v1/auth/password/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code, password }),
    }),
  citizenMe: () => request<Me | CitizenMe>('/api/v1/auth/me'),
  citizenRegister: (input: { full_name: string; email: string; password: string; reporter_id: string }) =>
    request<CitizenAuth>('/api/v1/auth/citizen/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  citizenLogin: (input: { email: string; password: string; reporter_id: string }) =>
    request<CitizenAuth>('/api/v1/auth/citizen/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  health: () => request<{ status: string }>('/api/health'),
  listIssues: (includeResolved = false) =>
    request<Issue[]>(`/api/v1/issues${includeResolved ? '?include_resolved=true' : ''}`),
  stats: () => request<CityStats>('/api/v1/stats'),
  contractors: () => request<ContractorStat[]>('/api/v1/stats/contractors'),
  cityBrief: () => request<CityBrief>('/api/v1/stats/city'),
  getIssue: (id: number) => request<IssueDetail>(`/api/v1/issues/${id}`),
  confirm: (id: number, reporterId: string) =>
    request<IssueDetail>(`/api/v1/issues/${id}/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reporter_id: reporterId }),
    }),
  unconfirm: (id: number, reporterId: string) =>
    request<IssueDetail>(`/api/v1/issues/${id}/confirm?reporter_id=${encodeURIComponent(reporterId)}`, {
      method: 'DELETE',
    }),
  feedback: (id: number, reporterId: string, fixed: boolean) =>
    request<IssueDetail>(`/api/v1/issues/${id}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reporter_id: reporterId, fixed }),
    }),
  myIssues: (reporterId: string) =>
    request<Issue[]>(`/api/v1/my/issues?reporter_id=${encodeURIComponent(reporterId)}`),
  notifications: (reporterId: string) =>
    request<AppNotification[]>(`/api/v1/notifications?reporter_id=${encodeURIComponent(reporterId)}`),
  readNotifications: (reporterId: string) =>
    request<void>('/api/v1/notifications/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reporter_id: reporterId }),
    }),
  submitIssue: (input: SubmitIssueInput) => {
    const form = new FormData()
    form.append('reporter_id', input.reporterId)
    form.append('lat', String(input.lat))
    form.append('lng', String(input.lng))
    form.append('text', input.text)
    if (input.address) form.append('address', input.address)
    for (const file of input.files) form.append('files', file.blob, file.name)
    return request<SubmitResult>('/api/v1/issues', { method: 'POST', body: form })
  },
}
