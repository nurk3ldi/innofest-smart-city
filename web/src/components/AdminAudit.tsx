import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { AuditEntry, AuditRole } from '../api/types'
import styles from './Admin.module.css'

const ROLE_LABEL: Record<AuditRole, string> = {
  admin: 'Әкімші',
  akimat: 'Әкімдік',
  moderator: 'Бақылаушы',
  organization: 'Мекеме',
  citizen: 'Тұрғын',
  guest: 'Қонақ',
}

const FILTERS: { value: AuditRole | ''; label: string }[] = [
  { value: '', label: 'Барлығы' },
  { value: 'admin', label: 'Әкімші' },
  { value: 'akimat', label: 'Әкімдік' },
  { value: 'moderator', label: 'Бақылаушы' },
  { value: 'organization', label: 'Мекеме' },
  { value: 'citizen', label: 'Тұрғын' },
  { value: 'guest', label: 'Қонақ' },
]

const pad = (value: number) => String(value).padStart(2, '0')

function formatDate(value: string): string {
  const date = new Date(value)
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} · ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export default function AdminAudit() {
  const [role, setRole] = useState<AuditRole | ''>('')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [entries, setEntries] = useState<AuditEntry[] | null>(null)
  const [more, setMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query), 300)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    let active = true
    setError(false)
    setEntries(null)
    api
      .auditLog({ role: role || undefined, q: search })
      .then((items) => {
        if (!active) return
        setEntries(items)
        setMore(items.length === 100)
      })
      .catch(() => active && setError(true))
    return () => {
      active = false
    }
  }, [role, search, attempt])

  const loadMore = async () => {
    if (!entries?.length) return
    setLoadingMore(true)
    try {
      const items = await api.auditLog({ role: role || undefined, q: search, beforeId: entries[entries.length - 1].id })
      setEntries((current) => [...(current ?? []), ...items])
      setMore(items.length === 100)
    } catch {
      setMore(true)
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        <div className={styles.tabs} role="tablist" aria-label="Кім">
          {FILTERS.map((filter) => (
            <button
              key={filter.value || 'all'}
              type="button"
              role="tab"
              aria-selected={role === filter.value}
              className={`${styles.tab} ${role === filter.value ? styles.tabActive : ''}`}
              onClick={() => setRole(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <input
          className={`${styles.search} ${styles.toolbarEnd}`}
          type="search"
          aria-label="Журналдан іздеу"
          placeholder="Іздеу: аты, әрекет, мәлімет"
          value={query}
          maxLength={100}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      {error ? (
        <div className={styles.empty}>
          <p>Журналды жүктеу мүмкін болмады</p>
          <button type="button" className={styles.ghost} onClick={() => setAttempt((value) => value + 1)}>
            Қайталау
          </button>
        </div>
      ) : entries === null ? (
        <div className={styles.list} aria-busy="true">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <div key={index} className={styles.skeleton} />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className={styles.empty}>
          <p>Жазба табылмады</p>
        </div>
      ) : (
        <>
          <ul className={styles.list}>
            {entries.map((entry) => (
              <li key={entry.id} className={styles.log}>
                <time dateTime={entry.created_at}>{formatDate(entry.created_at)}</time>
                <span className={styles.actor}>
                  <b>{entry.actor_name}</b>
                  <span className={styles.chip}>{ROLE_LABEL[entry.actor_role] ?? entry.actor_role}</span>
                </span>
                <span>
                  {entry.action}
                  {entry.issue_id ? <span className={styles.muted}> · № {entry.issue_id}</span> : null}
                </span>
                <span className={styles.detail}>{entry.detail}</span>
              </li>
            ))}
          </ul>
          {more && (
            <button type="button" className={`${styles.ghost} ${styles.more}`} disabled={loadingMore} onClick={loadMore}>
              {loadingMore ? 'Жүктелуде…' : 'Тағы көрсету'}
            </button>
          )}
        </>
      )}
    </div>
  )
}
