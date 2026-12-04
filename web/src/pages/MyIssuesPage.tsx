import { ArrowLeft01Icon, PlayIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../api/client'
import type { Issue, IssueDetail, IssueEvent } from '../api/types'
import MediaViewer, { type MediaItem } from '../components/MediaViewer'
import TopBar from '../components/TopBar'
import { CATEGORY_ICON, CATEGORY_TINT, SEVERITY_COLOR, STATUS_COLOR } from '../components/issueVisuals'
import { useDarkRoot } from '../hooks/useDarkRoot'
import { useReporterId } from '../hooks/useReporterId'
import styles from './MyIssuesPage.module.css'

const STAGES = [
  { status: 'new', label: 'Жіберілді' },
  { status: 'assigned', label: 'Мекемеге жіберілді' },
  { status: 'in_progress', label: 'Жұмыста' },
  { status: 'resolved', label: 'Шешілді' },
] as const

const ACTOR: Record<IssueEvent['actor'], string> = {
  citizen: 'Сіз',
  ai: 'ЖИ',
  moderator: 'Бақылаушы',
  organization: 'Мекеме',
}

const pad = (value: number) => String(value).padStart(2, '0')

function formatDate(value: string): string {
  const date = new Date(value)
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} · ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function ago(value: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 60000))
  if (minutes < 1) return 'жаңа ғана'
  if (minutes < 60) return `${minutes} мин бұрын`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} сағ бұрын`
  return `${Math.round(hours / 24)} күн бұрын`
}

function useDesktop(): boolean {
  const query = '(min-width: 900px)'
  const [desktop, setDesktop] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const list = window.matchMedia(query)
    const onChange = () => setDesktop(list.matches)
    list.addEventListener('change', onChange)
    return () => list.removeEventListener('change', onChange)
  }, [])
  return desktop
}

function Thumb({ issue }: { issue: Issue }) {
  const Icon = CATEGORY_ICON[issue.category]
  if (issue.photo_url) return <img className={styles.thumb} src={issue.photo_url} alt="" loading="lazy" />
  return (
    <span className={styles.thumb} style={{ background: CATEGORY_TINT[issue.category] ?? '#5a5658' }}>
      {Icon && <HugeiconsIcon icon={Icon} size={22} strokeWidth={1.8} />}
    </span>
  )
}

function Status({ issue }: { issue: Issue }) {
  return (
    <span className={styles.status}>
      <i style={{ background: STATUS_COLOR[issue.status] ?? '#fff' }} />
      {issue.status_label}
    </span>
  )
}

function Timeline({ issue }: { issue: IssueDetail }) {
  const rejected = issue.status === 'rejected'
  const reached = rejected ? -1 : STAGES.findIndex((stage) => stage.status === issue.status)
  const future = rejected ? [] : STAGES.slice(reached + 1)

  return (
    <ol className={styles.timeline}>
      {issue.events.map((event, index) => {
        const last = index === issue.events.length - 1
        return (
          <li key={`${event.created_at}-${index}`} className={`${styles.step} ${last ? styles.current : ''}`}>
            <i
              className={styles.marker}
              style={{ background: event.status === 'rejected' ? STATUS_COLOR.rejected : STATUS_COLOR[event.status] }}
            />
            <div>
              <p className={styles.stepTitle}>
                {event.note || event.status_label}
              </p>
              <p className={styles.stepMeta}>
                {ACTOR[event.actor]} · {formatDate(event.created_at)}
              </p>
            </div>
          </li>
        )
      })}
      {future.map((stage) => (
        <li key={stage.status} className={`${styles.step} ${styles.pending}`}>
          <i className={styles.marker} />
          <div>
            <p className={styles.stepTitle}>{stage.label}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

function Detail({
  issue,
  onBack,
  onFeedback,
}: {
  issue: IssueDetail
  onBack: () => void
  onFeedback: (fixed: boolean) => Promise<void>
}) {
  const [viewerAt, setViewerAt] = useState<number | null>(null)
  const [sending, setSending] = useState(false)
  const [feedbackError, setFeedbackError] = useState('')

  const media = useMemo<MediaItem[]>(() => {
    const before: MediaItem[] = issue.media.length
      ? issue.media.map((item) => ({ ...item }))
      : issue.photo_url
        ? [{ url: issue.photo_url, kind: 'photo' }]
        : []
    if (!issue.after_photo_url) return before
    return [
      ...before.map((item) => ({ ...item, label: 'Бұрын' })),
      { url: issue.after_photo_url, kind: 'photo' as const, label: 'Кейін' },
    ]
  }, [issue])

  const cover = media[0]
  const organization = issue.organization ?? issue.suggested_organization
  const askFeedback = issue.status === 'resolved' && issue.citizen_feedback === null

  const send = async (fixed: boolean) => {
    setSending(true)
    setFeedbackError('')
    try {
      await onFeedback(fixed)
    } catch (caught) {
      setFeedbackError(caught instanceof Error ? caught.message : 'Қате орын алды')
    } finally {
      setSending(false)
    }
  }

  return (
    <article className={styles.detail}>
      <button className={styles.back} type="button" onClick={onBack}>
        <HugeiconsIcon icon={ArrowLeft01Icon} size={18} strokeWidth={2} />
        Барлық шағымдар
      </button>

      {cover && (
        <button className={styles.hero} type="button" aria-label="Фотоларды ашу" onClick={() => setViewerAt(0)}>
          {cover.kind === 'video' ? (
            <video src={cover.url} muted playsInline preload="metadata" />
          ) : (
            <img src={cover.url} alt="" />
          )}
          {cover.kind === 'video' && (
            <span className={styles.play}>
              <HugeiconsIcon icon={PlayIcon} size={20} strokeWidth={2} />
            </span>
          )}
          {media.length > 1 && <span className={styles.count}>1/{media.length}</span>}
        </button>
      )}

      <header className={styles.head}>
        <Status issue={issue} />
        <h2 className={styles.detailTitle}>{issue.title || 'Шағым'}</h2>
        <p className={styles.date}>{formatDate(issue.created_at)}</p>
      </header>

      {askFeedback && (
        <div className={styles.ask}>
          <p>Мекеме мәселені шешілді деп белгіледі. Расында шешілді ме?</p>
          <div className={styles.askButtons}>
            <button className={styles.primary} type="button" disabled={sending} onClick={() => send(true)}>
              Иә, шешілді
            </button>
            <button className={styles.secondary} type="button" disabled={sending} onClick={() => send(false)}>
              Жоқ, шешілмеді
            </button>
          </div>
          {feedbackError && <p className={styles.error}>{feedbackError}</p>}
        </div>
      )}

      <section className={styles.block}>
        <h3 className={styles.blockTitle}>Күйі</h3>
        <Timeline issue={issue} />
      </section>

      <dl className={styles.facts}>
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
        <div>
          <dt>Растағандар</dt>
          <dd>{issue.reports_count + issue.confirmations_count} адам</dd>
        </div>
      </dl>

      {issue.formal_text && (
        <section className={styles.block}>
          <h3 className={styles.blockTitle}>ЖИ жазған ресми өтініш</h3>
          <p className={styles.letter}>{issue.formal_text}</p>
        </section>
      )}

      {viewerAt !== null && <MediaViewer items={media} startIndex={viewerAt} onClose={() => setViewerAt(null)} />}
    </article>
  )
}

export default function MyIssuesPage() {
  useDarkRoot()
  const reporterId = useReporterId()
  const desktop = useDesktop()
  const navigate = useNavigate()
  const params = useParams()
  const [issues, setIssues] = useState<Issue[] | null>(null)
  const [listError, setListError] = useState('')
  const [detail, setDetail] = useState<IssueDetail | null>(null)
  const [detailError, setDetailError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let active = true
    api
      .myIssues(reporterId)
      .then((data) => {
        if (!active) return
        setIssues(data)
        setListError('')
      })
      .catch((caught: Error) => active && setListError(caught.message))
    return () => {
      active = false
    }
  }, [reporterId, version])

  const paramId = params.id ? Number(params.id) : null
  const selectedId = paramId ?? (desktop && issues?.length ? issues[0].id : null)

  useEffect(() => {
    if (selectedId === null) return
    let active = true
    setDetailError('')
    api
      .getIssue(selectedId)
      .then((data) => active && setDetail(data))
      .catch((caught: Error) => active && setDetailError(caught.message))
    return () => {
      active = false
    }
  }, [selectedId, version])

  const onFeedback = useCallback(
    async (fixed: boolean) => {
      if (selectedId === null) return
      await api.feedback(selectedId, reporterId, fixed)
      setVersion((value) => value + 1)
    },
    [selectedId, reporterId],
  )

  const showDetail = selectedId !== null
  const current = detail && detail.id === selectedId ? detail : null

  return (
    <div className={styles.page}>
      <TopBar />
      <main
        className={`${styles.layout} ${paramId !== null ? styles.detailOpen : ''} ${issues?.length === 0 ? styles.layoutEmpty : ''}`}
      >
        <section className={`${styles.card} ${styles.listCard}`}>
          <h1 className={styles.title}>
            Менің шағымдарым
            {issues && issues.length > 0 && <span className={styles.total}>{issues.length}</span>}
          </h1>

          {issues === null && !listError && (
            <ul className={styles.list} aria-busy="true">
              {[0, 1, 2].map((index) => (
                <li key={index} className={styles.skeleton} />
              ))}
            </ul>
          )}

          {listError && (
            <div className={styles.empty}>
              <p>Шағымдарды жүктеу мүмкін болмады</p>
              <button className={styles.secondary} type="button" onClick={() => setVersion((value) => value + 1)}>
                Қайталау
              </button>
            </div>
          )}

          {issues && issues.length === 0 && (
            <div className={styles.empty}>
              <p>Сізде әлі шағым жоқ</p>
              <Link className={styles.primary} to="/report">
                Шағым жіберу
              </Link>
            </div>
          )}

          {issues && issues.length > 0 && (
            <ul className={styles.list}>
              {issues.map((issue) => (
                <li key={issue.id}>
                  <button
                    className={`${styles.row} ${issue.id === selectedId ? styles.rowActive : ''}`}
                    type="button"
                    aria-current={issue.id === selectedId}
                    onClick={() => navigate(`/my/${issue.id}`, { replace: desktop && paramId !== null })}
                  >
                    <Thumb issue={issue} />
                    <span className={styles.rowText}>
                      <span className={styles.rowTitle}>{issue.title || 'Шағым'}</span>
                      <span className={styles.rowMeta}>
                        <Status issue={issue} />
                        <span className={styles.ago}>{ago(issue.updated_at)}</span>
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${styles.card} ${styles.detailCard}`}>
          {!showDetail && <div className={styles.empty}>{issues?.length ? <p>Шағымды таңдаңыз</p> : null}</div>}
          {showDetail && detailError && (
            <div className={styles.empty}>
              <p>Шағымды ашу мүмкін болмады</p>
              <button className={styles.secondary} type="button" onClick={() => setVersion((value) => value + 1)}>
                Қайталау
              </button>
            </div>
          )}
          {showDetail && !detailError && !current && <div className={styles.loading} aria-busy="true" />}
          {showDetail && current && (
            <Detail key={current.id} issue={current} onBack={() => navigate('/my')} onFeedback={onFeedback} />
          )}
        </section>
      </main>
    </div>
  )
}
