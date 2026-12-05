import { File } from 'expo-file-system'
import { API_URL } from '../config'
import type { AppNotification, CitizenAuth, CitizenMe, CityBrief, Issue, IssueDetail, Meta, SubmitResult } from './types'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const TIMEOUT_MS = 90_000

let authToken: string | null = null

export function setAuthToken(token: string | null) {
  authToken = token
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  let response: Response
  try {
    const headers = new Headers(init?.headers)
    if (authToken) headers.set('Authorization', `Bearer ${authToken}`)
    response = await fetch(`${API_URL}${path}`, { ...init, headers, signal: controller.signal })
  } catch {
    throw new ApiError(0, 'Интернет байланысы жоқ')
  } finally {
    clearTimeout(timer)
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

function json(body: unknown): RequestInit {
  return { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
}

export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null
  return path.startsWith('http') ? path : `${API_URL}${path}`
}

export interface LocalFile {
  uri: string
  name: string
  type: string
}

export interface SubmitIssueInput {
  reporterId: string
  lat: number
  lng: number
  text: string
  address?: string
  files: LocalFile[]
}

export const api = {
  register: (input: { full_name: string; email: string; password: string; reporter_id: string }) =>
    request<CitizenAuth>('/api/v1/auth/citizen/register', json(input)),
  login: (input: { email: string; password: string; reporter_id: string }) =>
    request<CitizenAuth>('/api/v1/auth/citizen/login', json(input)),
  me: () => request<CitizenMe>('/api/v1/auth/me'),
  passwordForgot: (email: string) => request<{ detail: string }>('/api/v1/auth/password/forgot', json({ email })),
  passwordReset: (email: string, code: string, password: string) =>
    request<void>('/api/v1/auth/password/reset', json({ email, code, password })),
  logout: () => request<void>('/api/v1/auth/logout', { method: 'POST' }),
  health: () => request<{ status: string }>('/api/health'),
  meta: () => request<Meta>('/api/v1/meta'),
  listIssues: (includeResolved = false) =>
    request<Issue[]>(`/api/v1/issues${includeResolved ? '?include_resolved=true' : ''}`),
  getIssue: (id: number) => request<IssueDetail>(`/api/v1/issues/${id}`),
  cityBrief: () => request<CityBrief>('/api/v1/stats/city'),
  confirm: (id: number, reporterId: string) =>
    request<IssueDetail>(`/api/v1/issues/${id}/confirm`, json({ reporter_id: reporterId })),
  unconfirm: (id: number, reporterId: string) =>
    request<IssueDetail>(`/api/v1/issues/${id}/confirm?reporter_id=${encodeURIComponent(reporterId)}`, {
      method: 'DELETE',
    }),
  feedback: (id: number, reporterId: string, fixed: boolean, comment = '') =>
    request<IssueDetail>(`/api/v1/issues/${id}/feedback`, json({ reporter_id: reporterId, fixed, comment })),
  myIssues: (reporterId: string) =>
    request<Issue[]>(`/api/v1/my/issues?reporter_id=${encodeURIComponent(reporterId)}`),
  notifications: (reporterId: string) =>
    request<AppNotification[]>(`/api/v1/notifications?reporter_id=${encodeURIComponent(reporterId)}`),
  readNotifications: (reporterId: string) =>
    request<void>('/api/v1/notifications/read', json({ reporter_id: reporterId })),
  submitIssue: (input: SubmitIssueInput) => {
    const form = new FormData()
    form.append('reporter_id', input.reporterId)
    form.append('lat', String(input.lat))
    form.append('lng', String(input.lng))
    form.append('text', input.text)
    if (input.address) form.append('address', input.address)
    for (const file of input.files) form.append('files', new File(file.uri), file.name)
    return request<SubmitResult>('/api/v1/issues', { method: 'POST', body: form })
  },
}
