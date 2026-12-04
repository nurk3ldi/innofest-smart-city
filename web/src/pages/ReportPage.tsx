import {
  Add01Icon,
  Alert02Icon,
  Camera01Icon,
  Cancel01Icon,
  FullScreenIcon,
  ImageUpload01Icon,
  CheckmarkCircle02Icon,
  Location01Icon,
  PlayIcon,
  Refresh01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { api } from '../api/client'
import type { SubmitResult } from '../api/types'
import MapPicker, { type Point } from '../components/MapPicker'
import MediaViewer from '../components/MediaViewer'
import TopBar from '../components/TopBar'
import WarrantyCard from '../components/WarrantyCard'
import { useDarkRoot } from '../hooks/useDarkRoot'
import { CITY_CENTER, useGeolocation } from '../hooks/useGeolocation'
import { useReporterId } from '../hooks/useReporterId'
import { compressImage } from '../lib/image'
import styles from './ReportPage.module.css'

interface Picked {
  id: string
  file: File
  url: string
  isVideo: boolean
}

const MAX_FILES = 5
const MAX_VIDEO_BYTES = 20 * 1024 * 1024

const SEVERITY_COLOR = {
  high: '#FF5C5C',
  medium: '#FF9F43',
  low: '#F5D547',
} as const

export default function ReportPage() {
  useDarkRoot()
  const reporterId = useReporterId()
  const { state: geo, detect } = useGeolocation()
  const [items, setItems] = useState<Picked[]>([])
  const [active, setActive] = useState(0)
  const [addMenu, setAddMenu] = useState(false)
  const [viewer, setViewer] = useState(false)
  const [warrantyPhoto, setWarrantyPhoto] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [point, setPoint] = useState<Point | null>(null)
  const [picking, setPicking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<SubmitResult | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const cameraInput = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const doneHeading = useRef<HTMLHeadingElement>(null)

  const urls = useRef<string[]>([])
  useEffect(() => {
    urls.current = items.map((item) => item.url)
  }, [items])
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), [])

  const picked = items[Math.min(active, items.length - 1)] ?? null

  useEffect(() => {
    if (result) doneHeading.current?.focus()
  }, [result])

  const located = point !== null || geo.status === 'ok'

  const locationLabel = point
      ? 'Картада белгіленді'
      : geo.status === 'ok'
      ? 'Қазіргі орныңыз (GPS)'
      : geo.status === 'detecting'
        ? 'Орныңыз анықталуда…'
        : 'GPS жоқ'

  const addFiles = (list: FileList | null | undefined) => {
    setAddMenu(false)
    if (!list || list.length === 0) return
    const files = Array.from(list).filter((file) => file.type.startsWith('image') || file.type.startsWith('video'))
    if (files.some((file) => file.type.startsWith('video') && file.size > MAX_VIDEO_BYTES)) {
      setError('Видео 20 МБ-тан аспауы керек')
      return
    }
    const room = MAX_FILES - items.length
    if (files.length > room) setError(`Ең көбі ${MAX_FILES} фото немесе видео`)
    else setError('')
    const added = files.slice(0, Math.max(room, 0)).map((file) => ({
      id: `${file.name}-${file.size}-${Math.random()}`,
      file,
      url: URL.createObjectURL(file),
      isVideo: file.type.startsWith('video'),
    }))
    if (fileInput.current) fileInput.current.value = ''
    if (cameraInput.current) cameraInput.current.value = ''
    if (added.length === 0) return
    setItems((current) => [...current, ...added])
    setActive(items.length)
  }

  const removeItem = (id: string) => {
    const index = items.findIndex((item) => item.id === id)
    if (index < 0) return
    URL.revokeObjectURL(items[index].url)
    setItems((current) => current.filter((item) => item.id !== id))
    setActive((value) => Math.max(0, value >= index ? value - 1 : value))
    setError('')
  }

  const makeCover = (id: string) => {
    setItems((current) => {
      const item = current.find((entry) => entry.id === id)
      return item ? [item, ...current.filter((entry) => entry.id !== id)] : current
    })
    setActive(0)
  }

  const clearFiles = () => {
    items.forEach((item) => URL.revokeObjectURL(item.url))
    setItems([])
    setActive(0)
    if (fileInput.current) fileInput.current.value = ''
    if (cameraInput.current) cameraInput.current.value = ''
  }

  const openAdd = () => {
    if (window.matchMedia('(pointer: fine)').matches) fileInput.current?.click()
    else setAddMenu((value) => !value)
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (items.length === 0 || busy || !located) return
    setBusy(true)
    setError('')
    try {
      const coords = point ?? (geo.status === 'ok' ? { lat: geo.lat, lng: geo.lng } : null)
      if (!coords) return
      const files = await Promise.all(
        items.map(async (item, index) =>
          item.isVideo
            ? { blob: item.file as Blob, name: item.file.name }
            : { blob: await compressImage(item.file), name: `photo-${index + 1}.jpg` },
        ),
      )
      const response = await api.submitIssue({
        reporterId,
        ...coords,
        text: text.trim(),
        files,
      })
      setResult(response)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды, қайталап көріңіз')
    } finally {
      setBusy(false)
    }
  }

  const reset = () => {
    clearFiles()
    setText('')
    setPoint(null)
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
            if (busy || result || items.length >= MAX_FILES) return
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault()
            setDragging(false)
            if (busy || result) return
            addFiles(event.dataTransfer.files)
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
            onChange={(event) => addFiles(event.target.files)}
          />
          <input
            ref={fileInput}
            className={styles.hiddenInput}
            type="file"
            accept="image/*,video/*"
            multiple
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => addFiles(event.target.files)}
          />
          {picked ? (
            picked.isVideo ? (
              <video key={picked.id} className={styles.preview} src={picked.url} muted playsInline autoPlay loop />
            ) : (
              <img key={picked.id} className={styles.preview} src={picked.url} alt="" />
            )
          ) : (
            <div className={styles.empty}>
              <span className={styles.emptyIcon}>
                <HugeiconsIcon icon={Camera01Icon} size={28} strokeWidth={1.8} />
              </span>
              <span className={styles.emptyTitle}>Фото немесе видео</span>
              <span className={styles.emptyHint}>{MAX_FILES} файлға дейін</span>
              <div className={styles.pickers}>
                <button
                  className={`${styles.picker} ${styles.pickerCamera}`}
                  type="button"
                  onClick={() => cameraInput.current?.click()}
                >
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
          {picked && !busy && (
            <div className={styles.tools}>
              <button className={styles.tool} type="button" aria-label="Толық экранда ашу" onClick={() => setViewer(true)}>
                <HugeiconsIcon icon={FullScreenIcon} size={18} strokeWidth={1.8} />
              </button>
              {!result && (
                <button className={styles.tool} type="button" aria-label="Осы файлды алып тастау" onClick={() => removeItem(picked.id)}>
                  <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={2} />
                </button>
              )}
            </div>
          )}
          {picked && !busy && items.length > 1 && (
            items[0].id === picked.id ? (
              <span className={styles.coverChip}>Мұқаба</span>
            ) : (
              !result && (
                <button className={styles.coverButton} type="button" onClick={() => makeCover(picked.id)}>
                  Мұқаба ету
                </button>
              )
            )
          )}
          {viewer && items.length > 0 && (
            <MediaViewer
              items={items.map((item, index) => ({
                url: item.url,
                kind: item.isVideo ? 'video' : 'photo',
                label: index === 0 && items.length > 1 ? 'Мұқаба' : undefined,
              }))}
              startIndex={Math.max(0, items.findIndex((item) => item.id === picked?.id))}
              onClose={() => setViewer(false)}
            />
          )}
          {warrantyPhoto && (
            <MediaViewer items={[{ url: warrantyPhoto, kind: 'photo' }]} startIndex={0} onClose={() => setWarrantyPhoto(null)} />
          )}
          {items.length > 0 && !busy && (
            <div className={styles.strip}>
              {items.map((item, index) => (
                <button
                  key={item.id}
                  className={`${styles.thumb} ${item.id === picked?.id ? styles.thumbActive : ''}`}
                  type="button"
                  aria-label={`${index + 1}-файл`}
                  onClick={() => setActive(index)}
                >
                  {item.isVideo ? <video src={item.url} muted playsInline preload="metadata" /> : <img src={item.url} alt="" />}
                  {item.isVideo && (
                    <span className={styles.thumbPlay}>
                      <HugeiconsIcon icon={PlayIcon} size={14} strokeWidth={2} />
                    </span>
                  )}
                </button>
              ))}
              {!result && items.length < MAX_FILES && (
                <button className={`${styles.thumb} ${styles.thumbAdd}`} type="button" aria-label="Тағы қосу" onClick={openAdd}>
                  <HugeiconsIcon icon={Add01Icon} size={22} strokeWidth={2} />
                </button>
              )}
              {addMenu && (
                <div className={styles.addMenu}>
                  <button type="button" onClick={() => cameraInput.current?.click()}>
                    <HugeiconsIcon icon={Camera01Icon} size={18} strokeWidth={1.8} />
                    Суретке түсіру
                  </button>
                  <button type="button" onClick={() => fileInput.current?.click()}>
                    <HugeiconsIcon icon={ImageUpload01Icon} size={18} strokeWidth={1.8} />
                    Галереядан
                  </button>
                </div>
              )}
            </div>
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
                    {result?.merged ? 'Шағымыңыз қосылды' : issue.warranty_case ? 'Кепілдік жағдайы анықталды' : 'Шағым жіберілді'}
                  </h1>
                  <p className={styles.sub}>
                    {result?.merged
                      ? `Бұл мәселе бұрын тіркелген. Енді оны ${issue.reports_count + issue.confirmations_count} адам растады.`
                      : issue.warranty_case
                        ? 'Бұл жер кепілдік мерзімі ішінде қайта бұзылған. Шағым мердігерден кепілдік бойынша жөндеуді талап етеді.'
                        : 'Мәселе картада пайда болды. Күйі өзгергенде хабарлама келеді.'}
                  </p>
                </div>
              </div>

              {issue.warranty && <WarrantyCard issue={issue} onOpen={setWarrantyPhoto} />}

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
                  <div className={styles.location}>
                    <span className={`${styles.pin} ${located ? styles.pinOk : ''}`}>
                      <HugeiconsIcon icon={Location01Icon} size={18} strokeWidth={1.8} />
                    </span>
                    <span className={styles.locationText}>{locationLabel}</span>
                    {geo.status === 'failed' && !point && (
                      <button className={styles.iconButton} type="button" aria-label="Қайта анықтау" onClick={detect}>
                        <HugeiconsIcon icon={Refresh01Icon} size={18} strokeWidth={1.8} />
                      </button>
                    )}
                    <button
                      className={`${styles.change} ${located ? '' : styles.changeNeeded}`}
                      type="button"
                      onClick={() => setPicking(true)}
                    >
                      {point ? 'Өзгерту' : 'Картадан'}
                    </button>
                  </div>
              </div>

              {picking && (
                <MapPicker
                  start={point ?? (geo.status === 'ok' ? { lat: geo.lat, lng: geo.lng } : CITY_CENTER)}
                  onPick={(value) => {
                    setPoint(value)
                    setPicking(false)
                  }}
                  onClose={() => setPicking(false)}
                />
              )}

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

              <button className={styles.submit} type="submit" disabled={items.length === 0 || busy || !located}>
                {busy ? 'ЖИ талдап жатыр…' : 'Жіберу'}
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  )
}
