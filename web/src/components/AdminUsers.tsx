import { Add01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { AdminOrganization, AdminUser, StaffRole } from '../api/types'
import styles from './Admin.module.css'
import { SelectField } from './Fields'

export const ROLE_LABEL: Record<StaffRole, string> = {
  admin: 'Әкімші',
  akimat: 'Әкімдік',
  moderator: 'Бақылаушы',
  organization: 'Мекеме',
}

const ROLE_OPTIONS = (Object.keys(ROLE_LABEL) as StaffRole[]).map((value) => ({ value, label: ROLE_LABEL[value] }))
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const pad = (value: number) => String(value).padStart(2, '0')

function formatDate(value: string | null): string {
  if (!value) return 'Кірмеген'
  const date = new Date(value)
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} · ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function errorText(caught: unknown, fallback: string): string {
  return caught instanceof Error ? caught.message : fallback
}

function CreateForm({
  organizations,
  onCreated,
  onCancel,
}: {
  organizations: AdminOrganization[]
  onCreated: (user: AdminUser) => void
  onCancel: () => void
}) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<StaffRole>('organization')
  const [organization, setOrganization] = useState(organizations[0]?.slug ?? '')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    if (fullName.trim().length < 2) return setError('Аты-жөнін жазыңыз')
    if (!EMAIL_PATTERN.test(email.trim())) return setError('Email дұрыс емес')
    if (password.length < 8) return setError('Құпиясөз кемінде 8 таңба')
    if (role === 'organization' && !organization) return setError('Мекемені таңдаңыз')
    setBusy(true)
    setError('')
    try {
      onCreated(
        await api.createUser({
          full_name: fullName.trim(),
          email: email.trim(),
          role,
          organization_slug: role === 'organization' ? organization : undefined,
          password,
        }),
      )
    } catch (caught) {
      setError(errorText(caught, 'Қосу мүмкін болмады'))
      setBusy(false)
    }
  }

  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>Жаңа қызметкер</h2>
      <div className={styles.form}>
        <label className={styles.field}>
          Аты-жөні
          <input value={fullName} maxLength={200} onChange={(event) => setFullName(event.target.value)} />
        </label>
        <label className={styles.field}>
          Email
          <input
            type="email"
            inputMode="email"
            autoComplete="off"
            value={email}
            maxLength={254}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <div className={styles.field}>
          Рөлі
          <SelectField label="Рөлі" value={role} options={ROLE_OPTIONS} onChange={setRole} />
        </div>
        <div className={styles.field}>
          Мекеме
          {role === 'organization' ? (
            <SelectField
              label="Мекеме"
              value={organization}
              options={organizations.map((item) => ({ value: item.slug, label: item.name }))}
              onChange={setOrganization}
            />
          ) : (
            <input value="—" disabled aria-label="Мекеме" />
          )}
        </div>
        <label className={`${styles.field} ${styles.wide}`}>
          Уақытша құпиясөз
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            maxLength={128}
            placeholder="Кемінде 8 таңба"
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
      </div>
      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.actions}>
        <button type="button" className={styles.primary} disabled={busy} onClick={submit}>
          {busy ? 'Қосылуда…' : 'Қосу'}
        </button>
        <button type="button" className={styles.ghost} disabled={busy} onClick={onCancel}>
          Бас тарту
        </button>
      </div>
    </section>
  )
}

function Editor({
  user,
  organizations,
  self,
  locked,
  onSaved,
  onClose,
}: {
  user: AdminUser
  organizations: AdminOrganization[]
  self: boolean
  locked: boolean
  onSaved: (user: AdminUser) => void
  onClose: () => void
}) {
  const [fullName, setFullName] = useState(user.full_name)
  const [role, setRole] = useState<StaffRole>(user.role)
  const [organization, setOrganization] = useState(user.organization?.slug ?? organizations[0]?.slug ?? '')
  const [active, setActive] = useState(user.is_active)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const save = async () => {
    if (fullName.trim().length < 2) return setError('Аты-жөнін жазыңыз')
    setBusy(true)
    setError('')
    setMessage('')
    try {
      onSaved(
        await api.updateUser(user.id, {
          full_name: fullName.trim(),
          role,
          organization_slug: role === 'organization' ? organization : undefined,
          is_active: active,
        }),
      )
      onClose()
    } catch (caught) {
      setError(errorText(caught, 'Сақтау мүмкін болмады'))
      setBusy(false)
    }
  }

  const changePassword = async () => {
    if (password.length < 8) return setError('Құпиясөз кемінде 8 таңба')
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await api.setUserPassword(user.id, password)
      setPassword('')
      setMessage('Құпиясөз ауыстырылды, қызметкер жүйеден шығарылды')
    } catch (caught) {
      setError(errorText(caught, 'Ауыстыру мүмкін болмады'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.editor}>
      <div className={styles.form}>
        <label className={styles.field}>
          Аты-жөні
          <input value={fullName} maxLength={200} onChange={(event) => setFullName(event.target.value)} />
        </label>
        <div className={styles.field}>
          Рөлі
          {self || locked ? (
            <input value={ROLE_LABEL[role]} disabled aria-label="Рөлі" />
          ) : (
            <SelectField label="Рөлі" value={role} options={ROLE_OPTIONS} onChange={setRole} />
          )}
        </div>
        <div className={styles.field}>
          Мекеме
          {role === 'organization' && !locked ? (
            <SelectField
              label="Мекеме"
              value={organization}
              options={organizations.map((item) => ({ value: item.slug, label: item.name }))}
              onChange={setOrganization}
            />
          ) : (
            <input value={role === 'organization' ? (user.organization?.name ?? '—') : '—'} disabled aria-label="Мекеме" />
          )}
        </div>
        <div className={styles.field}>
          Күйі
          <label className={styles.toggle}>
            <input type="checkbox" checked={active} disabled={self || locked} onChange={(event) => setActive(event.target.checked)} />
            {active ? 'Белсенді' : 'Бұғатталған'}
          </label>
        </div>
        <label className={`${styles.field} ${styles.wide}`}>
          Жаңа құпиясөз
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            maxLength={128}
            placeholder="Кемінде 8 таңба"
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
      </div>
      {locked && <p className={styles.note}>Демо аккаунт: демо кіру бұзылмас үшін рөлі, мекемесі және күйі өзгермейді.</p>}
      {error && <p className={styles.error}>{error}</p>}
      {message && <p className={styles.success}>{message}</p>}
      <div className={styles.actions}>
        <button type="button" className={styles.primary} disabled={busy} onClick={save}>
          {busy ? 'Сақталуда…' : 'Сақтау'}
        </button>
        <button type="button" className={styles.ghost} disabled={busy || !password} onClick={changePassword}>
          Құпиясөзді ауыстыру
        </button>
        <button type="button" className={styles.ghost} disabled={busy} onClick={onClose}>
          Жабу
        </button>
      </div>
    </div>
  )
}

export default function AdminUsers({ meId }: { meId: number }) {
  const [users, setUsers] = useState<AdminUser[] | null>(null)
  const [organizations, setOrganizations] = useState<AdminOrganization[]>([])
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<number | null>(null)

  useEffect(() => {
    let active = true
    setError(false)
    Promise.all([api.adminUsers(), api.adminOrganizations()])
      .then(([loadedUsers, loadedOrganizations]) => {
        if (!active) return
        setUsers(loadedUsers)
        setOrganizations(loadedOrganizations)
      })
      .catch(() => active && setError(true))
    return () => {
      active = false
    }
  }, [attempt])

  if (error) {
    return (
      <div className={styles.empty}>
        <p>Қызметкерлерді жүктеу мүмкін болмады</p>
        <button type="button" className={styles.ghost} onClick={() => setAttempt((value) => value + 1)}>
          Қайталау
        </button>
      </div>
    )
  }

  if (!users) {
    return (
      <div className={styles.list} aria-busy="true">
        {[0, 1, 2, 3, 4].map((index) => (
          <div key={index} className={styles.skeleton} />
        ))}
      </div>
    )
  }

  const replace = (next: AdminUser) => setUsers((current) => current?.map((item) => (item.id === next.id ? next : item)) ?? null)

  return (
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        <p className={styles.note}>Барлығы {users.length} қызметкер.</p>
        {!creating && (
          <button type="button" className={`${styles.primary} ${styles.toolbarEnd}`} onClick={() => setCreating(true)}>
            <HugeiconsIcon icon={Add01Icon} size={18} strokeWidth={2} />
            Қызметкер қосу
          </button>
        )}
      </div>

      {creating && (
        <CreateForm
          organizations={organizations}
          onCancel={() => setCreating(false)}
          onCreated={(user) => {
            setUsers((current) => [...(current ?? []), user])
            setCreating(false)
          }}
        />
      )}

      <section className={styles.card}>
        <div className={styles.list} role="table" aria-label="Қызметкерлер">
          <div className={`${styles.row} ${styles.headRow}`} role="row">
            <span role="columnheader">Қызметкер</span>
            <span role="columnheader">Рөлі</span>
            <span role="columnheader">Мекеме</span>
            <span role="columnheader">Соңғы кіру</span>
            <span role="columnheader">Күйі</span>
            <span />
          </div>
          {users.map((user) => (
            <div key={user.id} className={styles.row} role="row">
              <span className={styles.person} role="cell">
                <b>{user.full_name || user.email}</b>
                <span>{user.email}</span>
              </span>
              <span role="cell" className={styles.chips}>
                <span className={styles.chip}>{ROLE_LABEL[user.role]}</span>
                {user.is_demo && <span className={`${styles.chip} ${styles.demo}`}>Демо</span>}
              </span>
              <span role="cell" className={user.organization ? undefined : styles.muted}>
                {user.organization ? user.organization.name : '—'}
              </span>
              <span role="cell" className={styles.muted}>
                {formatDate(user.last_login_at)}
              </span>
              <span role="cell">
                <span className={`${styles.chip} ${user.is_active ? styles.on : styles.off}`}>
                  {user.is_active ? 'Белсенді' : 'Бұғатталған'}
                </span>
              </span>
              <span role="cell">
                <button
                  type="button"
                  className={`${styles.ghost} ${styles.small}`}
                  onClick={() => setEditing(editing === user.id ? null : user.id)}
                >
                  {editing === user.id ? 'Жабу' : 'Өзгерту'}
                </button>
              </span>
              {editing === user.id && (
                <Editor
                  user={user}
                  organizations={organizations}
                  self={user.id === meId}
                  locked={user.is_demo}
                  onSaved={replace}
                  onClose={() => setEditing(null)}
                />
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
