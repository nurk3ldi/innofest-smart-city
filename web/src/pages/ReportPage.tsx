import {
  Alert02Icon,
  Camera01Icon,
  Cancel01Icon,
  ImageUpload01Icon,
  CheckmarkCircle02Icon,
  Location01Icon,
  Refresh01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { api } from '../api/client'
import type { SubmitResult } from '../api/types'
import TopBar from '../components/TopBar'
import { useDarkRoot } from '../hooks/useDarkRoot'
import { CITY_CENTER, useGeolocation } from '../hooks/useGeolocation'
import { useReporterId } from '../hooks/useReporterId'
import { compressImage } from '../lib/image'
import styles from './ReportPage.module.css'

interface Picked {
  file: File
  url: string
  isVideo: boolean
}

const SEVERITY_COLOR = {
  high: '#FF5C5C',
  medium: '#FF9F43',
  low: '#F5D547',
} as const

export default function ReportPage() {
  useDarkRoot()
  const reporterId = useReporterId()
  const { state: geo, detect } = useGeolocation()
  const [picked, setPicked] = useState<Picked | null>(null)
  const [text, setText] = useState('')
  const [address, setAddress] = useState('')
  const [editingAddress, setEditingAddress] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<SubmitResult | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const cameraInput = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const doneHeading = useRef<HTMLHeadingElement>(null)

  useEffect(
    () => () => {
      if (picked) URL.revokeObjectURL(picked.url)
    },
    [picked],
  )

  useEffect(() => {
    if (result) doneHeading.current?.focus()
  }, [result])

  const locationLabel = address
    ? address
    : geo.status === 'ok'
      ? 'Қазіргі орныңыз (GPS)'
      : geo.status === 'detecting'
        ? 'Орныңыз анықталуда…'
        : 'Орны анықталмады'

  const onFile = (file: File | undefined) => {
    if (!file) return
    setPicked({ file, url: URL.createObjectURL(file), isVideo: file.type.startsWith('video') })
    setError('')
  }

  const clearFile = () => {
    setPicked(null)
    if (fileInput.current) fileInput.current.value = ''
    if (cameraInput.current) cameraInput.current.value = ''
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
      setResult(response)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды, қайталап көріңіз')
    } finally {
      setBusy(false)
    }
  }

  const reset = () => {
    clearFile()
    setText('')
    setAddress('')
    setEditingAddress(false)
    setResult(null)
    setError('')
    detect()
  }

  const issue = result?.issue
  const organization = issue?.organization ?? issue?.suggested_organization

  return (
    <div className={styles.page}>
      <TopBar />
      <main className={styles.layout}>
        <section
          className={`${styles.card} ${styles.mediaCard} ${picked ? styles.filled : ''} ${dragging ? styles.dragging : ''}`}
          onDragOver={(event) => {
            if (picked || busy || result) return
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault()
            setDragging(false)
            if (picked || busy || result) return
            onFile(event.dataTransfer.files?.[0])
          }}
        >
          <input
            ref={cameraInput}
            className={styles.hiddenInput}
            type="file"
            accept="image/*,video/*"
            capture="environment"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => onFile(event.target.files?.[0])}
          />
          <input
            ref={fileInput}
            className={styles.hiddenInput}
            type="file"
            accept="image/*,video/*"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => onFile(event.target.files?.[0])}
          />
          {picked ? (
            picked.isVideo ? (
              <video className={styles.preview} src={picked.url} muted playsInline autoPlay loop />
            ) : (
              <img className={styles.preview} src={picked.url} alt="" />
            )
          ) : (
            <div className={styles.empty}>
              <span className={styles.emptyIcon}>
                <HugeiconsIcon icon={Camera01Icon} size={28} strokeWidth={1.8} />
              </span>
              <span className={styles.emptyTitle}>Фото немесе видео</span>
              <div className={styles.pickers}>
                <button className={`${styles.picker} ${styles.pickerCamera}`} type="button" onClick={() => cameraInput.current?.click()}>
                  <HugeiconsIcon icon={Camera01Icon} size={20} strokeWidth={1.8} />
                  Суретке түсіру
                </button>
                <button className={styles.picker} type="button" onClick={() => fileInput.current?.click()}>
                  <HugeiconsIcon icon={ImageUpload01Icon} size={20} strokeWidth={1.8} />
                  <span className={styles.touchOnly}>Галереядан жүктеу</span>
                  <span className={styles.fineOnly}>Файл таңдау</span>
                </button>
              </div>
            </div>
          )}
          {busy && (
            <span className={styles.scan} aria-hidden="true">
              <i />
            </span>
          )}
          {picked && !busy && !result && (
            <button className={styles.remove} type="button" aria-label="Фотоны алып тастау" onClick={clearFile}>
              <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={2} />
            </button>
          )}
          {busy && <span className={styles.scanLabel}>ЖИ талдап жатыр…</span>}
        </section>

        <section className={`${styles.card} ${styles.formCard}`}>
          {issue ? (
            <div className={styles.done}>
              <div className={styles.doneHead}>
                <span className={styles.doneIcon}>
                  <HugeiconsIcon icon={CheckmarkCircle02Icon} size={26} strokeWidth={2} />
                </span>
                <div>
                  <h1 className={styles.title} ref={doneHeading} tabIndex={-1}>
                    {result?.merged ? 'Шағымыңыз қосылды' : 'Шағым жіберілді'}
                  </h1>
                  <p className={styles.sub}>
                    {result?.merged
                      ? `Бұл мәселе бұрын тіркелген. Енді оны ${issue.reports_count + issue.confirmations_count} адам растады.`
                      : 'Мәселе картада пайда болды. Күйі өзгергенде хабарлама келеді.'}
                  </p>
                </div>
              </div>

              {result?.ai_available === false ? (
                <p className={styles.notice}>ЖИ қазір қолжетімсіз — шағымды бақылаушы өзі қарайды.</p>
              ) : (
                <>
                  <div className={styles.aiHead}>
                    <span className={styles.badge}>ЖИ анықтады</span>
                  </div>
                  <dl className={styles.facts}>
                    <div>
                      <dt>Мәселе</dt>
                      <dd>{issue.title}</dd>
                    </div>
                    <div>
                      <dt>Санаты</dt>
                      <dd>{issue.category_label}</dd>
                    </div>
                    <div>
                      <dt>Қауіптілігі</dt>
                      <dd>
                        <i className={styles.dot} style={{ background: SEVERITY_COLOR[issue.severity] }} />
                        {issue.severity_label}
                      </dd>
                    </div>
                    <div>
                      <dt>Жауапты мекеме</dt>
                      <dd>{organization?.name ?? '—'}</dd>
                    </div>
                  </dl>
                  {issue.formal_text && (
                    <div className={styles.letter}>
                      <span className={styles.label}>ЖИ жазған ресми өтініш</span>
                      <p>{issue.formal_text}</p>
                    </div>
                  )}
                </>
              )}

              <div className={styles.actions}>
                <Link className={styles.primary} to="/home">
                  Картадан көру
                </Link>
                <button className={styles.secondary} type="button" onClick={reset}>
                  Жаңа шағым
                </button>
              </div>
            </div>
          ) : (
            <form className={styles.form} onSubmit={onSubmit} noValidate>
              <h1 className={styles.title}>Шағым жіберу</h1>

              <div className={styles.field}>
                {editingAddress ? (
                  <input
                    className={styles.input}
                    autoFocus
                    aria-label="Мекенжай"
                    placeholder="Көше, үй нөмірі"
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
                  <div className={styles.location}>
                    <span className={`${styles.pin} ${geo.status === 'ok' || address ? styles.pinOk : ''}`}>
                      <HugeiconsIcon icon={Location01Icon} size={18} strokeWidth={1.8} />
                    </span>
                    <span className={styles.locationText}>{locationLabel}</span>
                    {geo.status === 'failed' && !address && (
                      <button className={styles.iconButton} type="button" aria-label="Қайта анықтау" onClick={detect}>
                        <HugeiconsIcon icon={Refresh01Icon} size={18} strokeWidth={1.8} />
                      </button>
                    )}
                    <button className={styles.change} type="button" onClick={() => setEditingAddress(true)}>
                      {address ? 'Өзгерту' : 'Жазу'}
                    </button>
                  </div>
                )}
              </div>

              <div className={`${styles.field} ${styles.grow}`}>
                <textarea
                  id="report-text"
                  aria-label="Сипаттама"
                  className={`${styles.input} ${styles.textarea}`}
                  rows={4}
                  maxLength={2000}
                  placeholder="Не болды? Қысқаша жазыңыз"
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                />
              </div>

              {error && (
                <p className={styles.error} role="alert">
                  <HugeiconsIcon icon={Alert02Icon} size={18} strokeWidth={1.8} />
                  {error}
                </p>
              )}

              <button className={styles.submit} type="submit" disabled={!picked || busy}>
                {busy ? 'ЖИ талдап жатыр…' : 'Жіберу'}
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  )
}
