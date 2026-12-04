import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { OrganizationProfile, Requisites } from '../api/types'
import styles from './RequisitesForm.module.css'

const FIELDS: { key: keyof Requisites; label: string; placeholder: string; wide?: boolean; optional?: boolean }[] = [
  { key: 'legal_name', label: 'Заңды атауы', placeholder: '«Жол қызметі» ММ', wide: true },
  { key: 'bin', label: 'БСН', placeholder: '12 цифр' },
  { key: 'phone', label: 'Телефон', placeholder: '+7 7242 00 00 00', optional: true },
  { key: 'address', label: 'Заңды мекенжайы', placeholder: 'Қызылорда қ., …', wide: true },
  { key: 'head_position', label: 'Басшының лауазымы', placeholder: 'Директор' },
  { key: 'head_name', label: 'Басшының аты-жөні', placeholder: 'Т. Аты-жөні' },
]

const EMPTY: Requisites = { legal_name: '', bin: '', address: '', head_position: '', head_name: '', phone: '' }

export default function RequisitesForm({ slug, onSaved }: { slug: string; onSaved?: (profile: OrganizationProfile) => void }) {
  const [values, setValues] = useState<Requisites | null>(null)
  const [complete, setComplete] = useState(false)
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    api
      .profile(slug)
      .then((profile) => {
        setValues({ ...EMPTY, ...Object.fromEntries(FIELDS.map((field) => [field.key, profile[field.key] ?? ''])) })
        setComplete(profile.complete)
      })
      .catch(() => setError('Деректемелерді жүктеу мүмкін болмады'))
  }, [slug])

  if (!values) {
    return <section className={styles.card}>{error ? <p className={styles.error}>{error}</p> : <div className={styles.skeleton} />}</section>
  }

  const invalid = (key: keyof Requisites) => {
    const value = values[key].trim()
    if (key === 'bin') return value !== '' ? !/^\d{12}$/.test(value) : touched
    const field = FIELDS.find((item) => item.key === key)
    return touched && !field?.optional && value === ''
  }
  const hasErrors = FIELDS.some((field) => invalid(field.key)) || FIELDS.some((field) => !field.optional && !values[field.key].trim())

  const save = async () => {
    setTouched(true)
    if (hasErrors) return
    setBusy(true)
    setError('')
    try {
      const profile = await api.saveProfile(slug, {
        ...values,
        bin: values.bin.trim(),
      })
      setComplete(profile.complete)
      setSaved(true)
      onSaved?.(profile)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Сақтау мүмкін болмады')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={styles.card}>
      <header className={styles.head}>
        <h2 className={styles.title}>Мекеме деректемелері</h2>
        <span className={`${styles.badge} ${complete ? styles.ok : styles.todo}`}>{complete ? 'Толық' : 'Толтырылмаған'}</span>
      </header>
      <p className={styles.lead}>Жөндеу есебінде «Тапсырыс беруші» бөліміне осы деректер автоматты түрде қойылады.</p>

      <div className={styles.grid}>
        {FIELDS.map((field) => (
          <label key={field.key} className={`${styles.field} ${field.wide ? styles.wide : ''}`}>
            <span>
              {field.label}
              {field.optional && <small> · міндетті емес</small>}
            </span>
            <input
              className={invalid(field.key) ? styles.invalid : undefined}
              value={values[field.key]}
              placeholder={field.placeholder}
              inputMode={field.key === 'bin' ? 'numeric' : undefined}
              maxLength={field.key === 'bin' ? 12 : 300}
              onChange={(event) => {
                setSaved(false)
                const value = field.key === 'bin' ? event.target.value.replace(/\D/g, '') : event.target.value
                setValues({ ...values, [field.key]: value })
              }}
            />
            {invalid(field.key) && (
              <small className={styles.hint}>{field.key === 'bin' ? 'БСН 12 цифрдан тұрады' : 'Толтырыңыз'}</small>
            )}
          </label>
        ))}
      </div>

      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.actions}>
        <button type="button" className={styles.save} disabled={busy} onClick={save}>
          {busy ? 'Сақталуда…' : 'Сақтау'}
        </button>
        {saved && <span className={styles.saved}>Сақталды</span>}
      </div>
    </section>
  )
}
