import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api } from '../api/client'
import type { IssueDetail } from '../api/types'
import { CITY_CENTER, useGeolocation } from '../hooks/useGeolocation'
import { useReporterId } from '../hooks/useReporterId'
import Header from '../components/Header'
import { compressImage } from '../lib/image'
import styles from './ReportPage.module.css'

interface Picked {
  file: File
  url: string
  isVideo: boolean
}

const SEVERITY_CLASS = {
  high: styles.high,
  medium: styles.medium,
  low: styles.low,
} as const

export default function ReportPage() {
  const reporterId = useReporterId()
  const { state: geo, detect } = useGeolocation()
  const [picked, setPicked] = useState<Picked | null>(null)
  const [text, setText] = useState('')
  const [address, setAddress] = useState('')
  const [editingAddress, setEditingAddress] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<IssueDetail | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const doneButton = useRef<HTMLButtonElement>(null)

  useEffect(() => () => {
    if (picked) URL.revokeObjectURL(picked.url)
  }, [picked])

  useEffect(() => {
    if (result) doneButton.current?.focus()
  }, [result])

  const locationLabel = address
    ? address
    : geo.status === 'ok'
      ? `${geo.lat.toFixed(4)}, ${geo.lng.toFixed(4)}`
      : geo.status === 'detecting'
        ? 'Анықталуда…'
        : 'Анықталмады'

  const onFile = (file: File | undefined) => {
    if (!file) return
    setPicked({ file, url: URL.createObjectURL(file), isVideo: file.type.startsWith('video') })
    setError('')
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!picked || busy) return
    setBusy(true)
    setError('')
    try {
      const coords = !address && geo.status === 'ok' ? { lat: geo.lat, lng: geo.lng } : CITY_CENTER
      const file = picked.isVideo ? picked.file : await compressImage(picked.file)
      const response = await api.submitIssue({
        reporterId,
        ...coords,
        text: text.trim(),
        address: address.trim(),
        file,
        fileName: picked.isVideo ? picked.file.name : 'photo.jpg',
        isVideo: picked.isVideo,
      })
      setResult(response.issue)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды, қайталап көріңіз')
    } finally {
      setBusy(false)
    }
  }

  const reset = () => {
    setPicked(null)
    setText('')
    setAddress('')
    setEditingAddress(false)
    setResult(null)
    setError('')
    if (fileInput.current) fileInput.current.value = ''
    detect()
  }

  const organization = result?.organization ?? result?.suggested_organization

  return (
    <>
    <Header back />
    <main className={`${styles.page} ${result ? '' : styles.withFixedSubmit}`}>
      <h1 className={styles.title}>Шағым жіберу</h1>

      {result ? (
        <section className={`${styles.card} ${styles.done}`}>
          <div className={styles.check}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
          </div>
          <h2 className={styles.doneTitle}>Жіберілді</h2>
          <dl className={styles.result}>
            <div>
              <dt>Түрі</dt>
              <dd>{result.title}</dd>
            </div>
            <div>
              <dt>Қауіптілігі</dt>
              <dd>
                <i className={`${styles.dot} ${SEVERITY_CLASS[result.severity]}`} />
                {result.severity_label}
              </dd>
            </div>
            <div>
              <dt>Мекеме</dt>
              <dd>{organization?.name ?? '—'}</dd>
            </div>
          </dl>
          <button ref={doneButton} className={styles.submit} type="button" onClick={reset}>
            Дайын
          </button>
        </section>
      ) : (
        <form className={`${styles.card} ${styles.form}`} onSubmit={onSubmit} noValidate>
          <label className={`${styles.photo} ${picked ? styles.hasMedia : ''}`}>
            <input
              ref={fileInput}
              type="file"
              accept="image/*,video/*"
              capture="environment"
              onChange={(event) => onFile(event.target.files?.[0])}
            />
            {picked ? (
              <span className={styles.media}>
                {picked.isVideo ? (
                  <video src={picked.url} muted playsInline autoPlay loop />
                ) : (
                  <img src={picked.url} alt="" />
                )}
              </span>
            ) : (
              <span className={styles.photoEmpty}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
                <span>Фото қосу</span>
              </span>
            )}
          </label>

          <div className={styles.fields}>
            <div className={styles.field}>
              <span className={styles.label}>Орны</span>
              <div className={styles.loc}>
                {editingAddress ? (
                  <input
                    autoFocus
                    aria-label="Мекенжай"
                    defaultValue={address}
                    onBlur={(event) => {
                      setAddress(event.target.value.trim())
                      setEditingAddress(false)
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        event.currentTarget.blur()
                      }
                    }}
                  />
                ) : (
                  <>
                    <span>{locationLabel}</span>
                    <button type="button" className={styles.link} onClick={() => setEditingAddress(true)}>
                      Өзгерту
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className={`${styles.field} ${styles.grow}`}>
              <label className={styles.label} htmlFor="report-text">
                Сипаттама
              </label>
              <textarea
                id="report-text"
                rows={3}
                maxLength={2000}
                placeholder="Не болды? Қысқаша жазыңыз"
                value={text}
                onChange={(event) => setText(event.target.value)}
              />
            </div>

            {error && <p className={styles.error} role="alert">{error}</p>}

            <button
              className={`${styles.submit} ${busy ? styles.busy : ''}`}
              type="submit"
              disabled={!picked || busy}
            >
              {busy ? 'AI талдап жатыр…' : 'Жіберу'}
            </button>
          </div>
        </form>
      )}
    </main>
    </>
  )
}
