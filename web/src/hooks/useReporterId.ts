import { useSyncExternalStore } from 'react'

const KEY = 'reporter_id'
const ACCOUNT_KEY = 'snappo-citizen'
const EVENT = 'snappo-citizen-change'

export interface CitizenAccount {
  full_name: string
  email: string
}

function uuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

let fallbackId: string | null = null

function readOrCreate(): string {
  try {
    const existing = localStorage.getItem(KEY)
    if (existing && existing.length >= 8) return existing
    const created = uuid()
    localStorage.setItem(KEY, created)
    return created
  } catch {
    fallbackId ??= uuid()
    return fallbackId
  }
}

let accountRaw: string | null = null
let accountValue: CitizenAccount | null = null

function readAccount(): CitizenAccount | null {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(ACCOUNT_KEY)
  } catch {
    raw = null
  }
  if (raw === accountRaw) return accountValue
  accountRaw = raw
  try {
    accountValue = raw ? (JSON.parse(raw) as CitizenAccount) : null
  } catch {
    accountValue = null
  }
  return accountValue
}

function subscribe(callback: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === ACCOUNT_KEY) callback()
  }
  window.addEventListener(EVENT, callback)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener('storage', onStorage)
  }
}

function write(id: string, account: CitizenAccount | null) {
  try {
    localStorage.setItem(KEY, id)
    if (account) localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account))
    else localStorage.removeItem(ACCOUNT_KEY)
  } catch {
    fallbackId = id
  }
  window.dispatchEvent(new Event(EVENT))
}

export function signInCitizen(reporterId: string, account: CitizenAccount) {
  write(reporterId, account)
}

export function signOutCitizen() {
  write(uuid(), null)
}

export function currentReporterId(): string {
  return readOrCreate()
}

export function useReporterId(): string {
  return useSyncExternalStore(subscribe, readOrCreate)
}

export function useCitizenAccount(): CitizenAccount | null {
  return useSyncExternalStore(subscribe, readAccount)
}
