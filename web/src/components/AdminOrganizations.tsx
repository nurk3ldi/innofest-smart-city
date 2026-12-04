import { Add01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { AdminOrganization, CategoryRoute } from '../api/types'
import styles from './Admin.module.css'
import { SelectField } from './Fields'

const SLUG_PATTERN = /^[a-z][a-z0-9_]{1,39}$/
const COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/

function errorText(caught: unknown, fallback: string): string {
  return caught instanceof Error ? caught.message : fallback
}

function OrganizationForm({
  initial,
  onSubmit,
  onCancel,
}: {
  initial?: AdminOrganization
  onSubmit: (value: { slug: string; name: string; description: string; color: string }) => Promise<void>
  onCancel: () => void
}) {
  const [slug, setSlug] = useState(initial?.slug ?? '')
  const [name, setName] = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [color, setColor] = useState(initial?.color ?? '#475569')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    if (!initial && !SLUG_PATTERN.test(slug)) return setError('Код: латын кіші әріптері, сан және «_», 2–40 таңба')
    if (name.trim().length < 2) return setError('Атауын жазыңыз')
    if (!COLOR_PATTERN.test(color)) return setError('Түсі #rrggbb түрінде болсын')
    setBusy(true)
    setError('')
    try {
      await onSubmit({ slug, name: name.trim(), description: description.trim(), color })
    } catch (caught) {
      setError(errorText(caught, 'Сақтау мүмкін болмады'))
      setBusy(false)
    }
  }

  return (
    <>
      <div className={styles.form}>
        <label className={styles.field}>
          Атауы
          <input value={name} maxLength={200} onChange={(event) => setName(event.target.value)} />
        </label>
        <label className={styles.field}>
          Код (латынша)
          <input
            value={slug}
            maxLength={40}
            disabled={Boolean(initial)}
            placeholder="parks"
            onChange={(event) => setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
          />
        </label>
        <label className={`${styles.field} ${styles.wide}`}>
          Сипаттамасы
          <input value={description} maxLength={500} onChange={(event) => setDescription(event.target.value)} />
        </label>
        <div className={`${styles.field} ${styles.wide}`}>
          Түсі
          <div className={styles.colorField}>
            <input type="color" aria-label="Түсін таңдау" value={COLOR_PATTERN.test(color) ? color : '#475569'} onChange={(event) => setColor(event.target.value)} />
            <input aria-label="Түс коды" value={color} maxLength={7} onChange={(event) => setColor(event.target.value)} />
          </div>
        </div>
      </div>
      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.actions}>
        <button type="button" className={styles.primary} disabled={busy} onClick={submit}>
          {busy ? 'Сақталуда…' : initial ? 'Сақтау' : 'Қосу'}
        </button>
        <button type="button" className={styles.ghost} disabled={busy} onClick={onCancel}>
          Бас тарту
        </button>
      </div>
    </>
  )
}

function Routes({
  routes,
  organizations,
  onChanged,
}: {
  routes: CategoryRoute[]
  organizations: AdminOrganization[]
  onChanged: (route: CategoryRoute) => void
}) {
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')

  const change = async (code: string, slug: string) => {
    setError('')
    setSaved('')
    try {
      const route = await api.setCategoryRoute(code, slug)
      onChanged(route)
      setSaved(`«${route.name}» енді ${organizations.find((item) => item.slug === slug)?.name ?? slug} мекемесіне жіберіледі`)
    } catch (caught) {
      setError(errorText(caught, 'Сақтау мүмкін болмады'))
    }
  }

  return (
    <section className={styles.card}>
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle}>Санаттар бағыты</h2>
      </div>
      <p className={styles.note}>
        ЖИ шағымның санатын анықтағанда, бақылаушыға осы мекемені ұсынады. Бақылаушы оны әрқашан өзгерте алады.
      </p>
      <div className={styles.routes}>
        {routes.map((route) => (
          <div key={route.code} className={styles.route}>
            {route.name}
            <SelectField
              label={`${route.name}: мекеме`}
              value={route.organization_slug}
              options={organizations.map((item) => ({ value: item.slug, label: item.name }))}
              onChange={(slug) => change(route.code, slug)}
            />
          </div>
        ))}
      </div>
      {error && <p className={styles.error}>{error}</p>}
      {saved && <p className={styles.success}>{saved}</p>}
    </section>
  )
}

export default function AdminOrganizations() {
  const [organizations, setOrganizations] = useState<AdminOrganization[] | null>(null)
  const [routes, setRoutes] = useState<CategoryRoute[]>([])
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)

  const reload = () => setAttempt((value) => value + 1)

  useEffect(() => {
    let active = true
    setError(false)
    Promise.all([api.adminOrganizations(), api.categoryRoutes()])
      .then(([loaded, loadedRoutes]) => {
        if (!active) return
        setOrganizations(loaded)
        setRoutes(loadedRoutes)
      })
      .catch(() => active && setError(true))
    return () => {
      active = false
    }
  }, [attempt])

  if (error) {
    return (
      <div className={styles.empty}>
        <p>Мекемелерді жүктеу мүмкін болмады</p>
        <button type="button" className={styles.ghost} onClick={reload}>
          Қайталау
        </button>
      </div>
    )
  }

  if (!organizations) {
    return (
      <div className={styles.orgGrid} aria-busy="true">
        {[0, 1, 2].map((index) => (
          <div key={index} className={styles.skeleton} style={{ height: 220 }} />
        ))}
      </div>
    )
  }

  const categoryName = (code: string) => routes.find((route) => route.code === code)?.name ?? code

  return (
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        <p className={styles.note}>Барлығы {organizations.length} мекеме.</p>
        {!creating && (
          <button type="button" className={`${styles.primary} ${styles.toolbarEnd}`} onClick={() => setCreating(true)}>
            <HugeiconsIcon icon={Add01Icon} size={18} strokeWidth={2} />
            Мекеме қосу
          </button>
        )}
      </div>

      {creating && (
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Жаңа мекеме</h2>
          <OrganizationForm
            onCancel={() => setCreating(false)}
            onSubmit={async (value) => {
              const created = await api.createOrganization(value)
              setOrganizations((current) => [...(current ?? []), created])
              setCreating(false)
            }}
          />
        </section>
      )}

      <div className={styles.orgGrid}>
        {organizations.map((organization) => (
          <article key={organization.slug} className={styles.orgCard}>
            <div className={styles.orgTitle}>
              <i style={{ background: organization.color }} />
              <b>{organization.name}</b>
              <code>{organization.slug}</code>
            </div>
            {editing === organization.slug ? (
              <OrganizationForm
                initial={organization}
                onCancel={() => setEditing(null)}
                onSubmit={async ({ name, description, color }) => {
                  const updated = await api.updateOrganization(organization.slug, { name, description, color })
                  setOrganizations((current) => current?.map((item) => (item.slug === updated.slug ? updated : item)) ?? null)
                  setEditing(null)
                }}
              />
            ) : (
              <>
                <p className={styles.note}>{organization.description || 'Сипаттамасы жоқ'}</p>
                <dl className={styles.stats}>
                  <div>
                    <dt>Қызметкер</dt>
                    <dd className="num">{organization.users}</dd>
                  </div>
                  <div>
                    <dt>Ашық шағым</dt>
                    <dd className="num">{organization.open_issues}</dd>
                  </div>
                </dl>
                <div className={styles.chips}>
                  {organization.categories.length ? (
                    organization.categories.map((code) => (
                      <span key={code} className={styles.chip}>
                        {categoryName(code)}
                      </span>
                    ))
                  ) : (
                    <span className={styles.muted}>Санат бекітілмеген</span>
                  )}
                </div>
                <div className={styles.actions}>
                  <button type="button" className={`${styles.ghost} ${styles.small}`} onClick={() => setEditing(organization.slug)}>
                    Өзгерту
                  </button>
                </div>
              </>
            )}
          </article>
        ))}
      </div>

      <Routes
        routes={routes}
        organizations={organizations}
        onChanged={(route) => {
          setRoutes((current) => current.map((item) => (item.code === route.code ? route : item)))
          setOrganizations(
            (current) =>
              current?.map((item) => ({
                ...item,
                categories:
                  item.slug === route.organization_slug
                    ? [...item.categories.filter((code) => code !== route.code), route.code]
                    : item.categories.filter((code) => code !== route.code),
              })) ?? null,
          )
        }}
      />
    </div>
  )
}
