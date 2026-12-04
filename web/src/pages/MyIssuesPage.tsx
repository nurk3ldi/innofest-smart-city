import { ArrowLeft01Icon, ArrowRight01Icon, FullScreenIcon, PlayIcon, Search01Icon } from '@hugeicons/core-free-icons'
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

const FILTERS = [
  { value: 'all', label: 'Барлығы' },
  { value: 'new', label: 'Жаңа' },
  { value: 'assigned', label: 'Мекемеге жіберілді' },
  { value: 'in_progress', label: 'Жұмыста' },
  { value: 'resolved', label: 'Шешілді' },
  { value: 'rejected', label: 'Қабылданбады' },
] as const

const PAGE_SIZE = 5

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

function shortDate(value: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`
}

function Warranty({ issue, onOpen }: { issue: IssueDetail; onOpen: (url: string) => void }) {
  const warranty = issue.warranty
  if (!warranty) return null
  const photos = [
    { url: warranty.before_photo_url, label: 'Бұрын' },
    { url: warranty.after_photo_url, label: 'Жөндеуден кейін' },
  ].filter((item): item is { url: string; label: string } => Boolean(item.url))
  return (
    <section className={styles.warranty}>
      <div className={styles.warrantyHead}>
        <span className={styles.warrantyChip}>Кепілдік жағдайы</span>
        <p>Бұл орын бұрын жөнделген, кепілдік мерзімі әлі бітпеген. Қайта жөндеу — мердігердің есебінен.</p>
      </div>
      <dl className={styles.warrantyFacts}>
        <div>
          <dt>Жөнделген</dt>
          <dd>{shortDate(warranty.fixed_at)}</dd>
        </div>
        <div>
          <dt>Кепілдік</dt>
          <dd>{shortDate(warranty.warranty_until)} дейін</dd>
        </div>
        <div className={styles.warrantyWide}>
          <dt>Мердігер</dt>
          <dd>{warranty.contractor ?? 'көрсетілмеген'}</dd>
        </div>
      </dl>
      {photos.length > 0 && (
        <div className={styles.warrantyPhotos}>
          {photos.map((photo) => (
            <button key={photo.url} type="button" onClick={() => onOpen(photo.url)}>
              <img src={photo.url} alt="" />
              <span>{photo.label}</span>
            </button>
          ))}
        </div>
      )}
      {warranty.ai_comment && (
        <p className={styles.warrantyAi}>
          <b>ЖИ:</b> {warranty.ai_comment}
        </p>
      )}
    </section>
  )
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
  const [warrantyPhoto, setWarrantyPhoto] = useState<string | null>(null)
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

  const [activeIndex, setActiveIndex] = useState(0)
  const active = media[Math.min(activeIndex, media.length - 1)]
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

      {active && (
        <div className={styles.gallery}>
          <div className={styles.stage}>
            {active.kind === 'video' ? (
              <video key={active.url} src={active.url} controls playsInline preload="metadata" />
            ) : (
              <img src={active.url} alt="" />
            )}
            {active.label && <span className={styles.stageLabel}>{active.label}</span>}
            <button className={styles.expand} type="button" aria-label="Толық экранда ашу" onClick={() => setViewerAt(activeIndex)}>
              <HugeiconsIcon icon={FullScreenIcon} size={18} strokeWidth={1.8} />
            </button>
          </div>
          {media.length > 1 && (
            <div className={styles.strip}>
              {media.map((item, index) => (
                <button
                  key={item.url}
                  className={`${styles.stripItem} ${index === activeIndex ? styles.stripActive : ''}`}
                  type="button"
                  aria-label={`${index + 1}-файл`}
                  onClick={() => setActiveIndex(index)}
                >
                  {item.kind === 'video' ? <video src={item.url} muted playsInline preload="metadata" /> : <img src={item.url} alt="" />}
                  {item.kind === 'video' && (
                    <span className={styles.stripPlay}>
                      <HugeiconsIcon icon={PlayIcon} size={14} strokeWidth={2} />
                    </span>
                  )}
                  {item.label && <span className={styles.stripLabel}>{item.label}</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <header className={styles.head}>
        <Status issue={issue} />
        <h2 className={styles.detailTitle}>{issue.title || 'Шағым'}</h2>
        <p className={styles.date}>{formatDate(issue.created_at)}</p>
      </header>

      <Warranty issue={issue} onOpen={setWarrantyPhoto} />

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
      {warrantyPhoto && (
        <MediaViewer items={[{ url: warrantyPhoto, kind: 'photo' }]} startIndex={0} onClose={() => setWarrantyPhoto(null)} />
      )}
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
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['value']>('all')
  const [page, setPage] = useState(0)

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: issues?.length ?? 0 }
    for (const issue of issues ?? []) result[issue.status] = (result[issue.status] ?? 0) + 1
    return result
  }, [issues])

  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('kk')
    return (issues ?? []).filter(
      (issue) =>
        (filter === 'all' || issue.status === filter) &&
        (!needle ||
          [issue.title, issue.summary, issue.category_label, issue.address, issue.organization?.name ?? '']
            .join(' ')
            .toLocaleLowerCase('kk')
            .includes(needle)),
    )
  }, [issues, query, filter])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pages - 1)
  const visible = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE)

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
  const selectedId = paramId ?? (desktop && visible.length ? visible[0].id : null)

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
        className={`${styles.layout} ${paramId !== null ? styles.detailOpen : ''} ${issues?.length === 0 && paramId === null ? styles.layoutEmpty : ''}`}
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
            <>
              <div className={styles.tools}>
                <label className={styles.search}>
                  <HugeiconsIcon icon={Search01Icon} size={18} strokeWidth={1.8} />
                  <input
                    type="search"
                    placeholder="Іздеу"
                    aria-label="Шағымдарды іздеу"
                    value={query}
                    onChange={(event) => {
                      setQuery(event.target.value)
                      setPage(0)
                    }}
                  />
                </label>
                <div className={styles.chips} role="group" aria-label="Күйі бойынша сүзгі">
                  {FILTERS.filter((item) => item.value === 'all' || counts[item.value]).map((item) => (
                    <button
                      key={item.value}
                      className={`${styles.chip} ${filter === item.value ? styles.chipActive : ''}`}
                      type="button"
                      aria-pressed={filter === item.value}
                      onClick={() => {
                        setFilter(item.value)
                        setPage(0)
                      }}
                    >
                      {item.value !== 'all' && <i style={{ background: STATUS_COLOR[item.value] }} />}
                      {item.label}
                      <span>{counts[item.value] ?? 0}</span>
                    </button>
                  ))}
                </div>
              </div>

              {visible.length === 0 ? (
                <div className={styles.empty}>
                  <p>Ештеңе табылмады</p>
                  <button
                    className={styles.secondary}
                    type="button"
                    onClick={() => {
                      setQuery('')
                      setFilter('all')
                    }}
                  >
                    Сүзгіні тазалау
                  </button>
                </div>
              ) : (
                <ul className={styles.list}>
                  {visible.map((issue) => (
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
                            {issue.warranty_case && <span className={styles.warrantyTag}>Кепілдік</span>}
                            <span className={styles.ago}>{ago(issue.updated_at)}</span>
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {pages > 1 && (
                <nav className={styles.pager} aria-label="Беттер">
                  <button
                    className={styles.pageArrow}
                    type="button"
                    aria-label="Алдыңғы бет"
                    disabled={currentPage === 0}
                    onClick={() => setPage(currentPage - 1)}
                  >
                    <HugeiconsIcon icon={ArrowLeft01Icon} size={18} strokeWidth={2} />
                  </button>
                  {Array.from({ length: pages }, (_, index) => (
                    <button
                      key={index}
                      className={`${styles.pageNumber} ${index === currentPage ? styles.pageActive : ''}`}
                      type="button"
                      aria-current={index === currentPage ? 'page' : undefined}
                      onClick={() => setPage(index)}
                    >
                      {index + 1}
                    </button>
                  ))}
                  <button
                    className={styles.pageArrow}
                    type="button"
                    aria-label="Келесі бет"
                    disabled={currentPage === pages - 1}
                    onClick={() => setPage(currentPage + 1)}
                  >
                    <HugeiconsIcon icon={ArrowRight01Icon} size={18} strokeWidth={2} />
                  </button>
                </nav>
              )}
            </>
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
