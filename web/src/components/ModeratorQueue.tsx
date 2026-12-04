import {
  ArrowLeft01Icon,
  Cancel01Icon,
  FilterHorizontalIcon,
  FullScreenIcon,
  PlayIcon,
  Search01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { api } from '../api/client'
import type { Issue, IssueDetail, IssueEvent, Meta, ModerationQuery } from '../api/types'
import shared from '../pages/MyIssuesPage.module.css'
import LocationMap from './LocationMap'
import MediaViewer, { type MediaItem } from './MediaViewer'
import WarrantyCard from './WarrantyCard'
import { CATEGORY_ICON, CATEGORY_TINT, SEVERITY_COLOR, STATUS_COLOR } from './issueVisuals'
import styles from './ModeratorQueue.module.css'

export type QueueSection = 'new' | 'warranty' | 'flagged' | 'ai_failed' | 'disputed' | 'assigned' | 'in_progress'

export type QueueAction = (issue: IssueDetail, onDone: (message: string) => void) => ReactNode

const QUERIES: Record<QueueSection, ModerationQuery> = {
  new: { status: ['new'] },
  warranty: { status: ['new'], warranty: true },
  flagged: { status: ['new'], flagged: true },
  ai_failed: { status: ['new'] },
  disputed: { status: ['assigned'], disputed: true },
  assigned: { status: ['assigned'] },
  in_progress: { status: ['in_progress'] },
}

const EMPTY: Record<QueueSection, string> = {
  new: 'Жаңа шағым жоқ. Барлығы қаралды',
  warranty: 'Кепілдік жағдайы жоқ',
  flagged: 'Күмәнді шағым жоқ',
  ai_failed: 'ЖИ талдамаған шағым жоқ',
  disputed: 'Дауланған шағым жоқ',
  assigned: 'Мекемеде күтіп тұрған шағым жоқ',
  in_progress: 'Жұмыстағы шағым жоқ',
}

const REASONS = ['Спам немесе жарнама', 'Қалалық мәселе емес', 'Қайталанған шағым', 'Фото мен мәтін түсініксіз']

const ACTOR: Record<IssueEvent['actor'], string> = {
  citizen: 'Тұрғын',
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
  if (issue.photo_url) return <img className={shared.thumb} src={issue.photo_url} alt="" loading="lazy" />
  return (
    <span className={shared.thumb} style={{ background: CATEGORY_TINT[issue.category] ?? '#5a5658' }}>
      {Icon && <HugeiconsIcon icon={Icon} size={22} strokeWidth={1.8} />}
    </span>
  )
}

function Badges({ issue, moderation = true }: { issue: Issue; moderation?: boolean }) {
  return (
    <>
      {issue.warranty_case && <span className={`${styles.badge} ${styles.warranty}`}>Кепілдік</span>}
      {moderation && issue.ai_flagged && <span className={`${styles.badge} ${styles.flagged}`}>Күмәнді</span>}
      {moderation && issue.ai_status === 'failed' && <span className={styles.badge}>ЖИ жоқ</span>}
      {issue.citizen_feedback === 'disputed' && <span className={`${styles.badge} ${styles.disputed}`}>Даулы</span>}
    </>
  )
}

function Row({
  issue,
  active,
  moderation,
  onClick,
}: {
  issue: Issue
  active: boolean
  moderation: boolean
  onClick: () => void
}) {
  return (
    <button className={`${shared.row} ${active ? shared.rowActive : ''}`} type="button" onClick={onClick} aria-current={active}>
      <Thumb issue={issue} />
      <span className={shared.rowText}>
        <span className={shared.rowTitle}>{issue.title || 'Шағым'}</span>
        <span className={shared.rowMeta}>
          <span className={styles.severity}>
            <i style={{ background: SEVERITY_COLOR[issue.severity] }} />
            {issue.severity_label}
          </span>
          <Badges issue={issue} moderation={moderation} />
          <span className={shared.ago}>
            {issue.reports_count + issue.confirmations_count} адам · {ago(issue.created_at)}
          </span>
        </span>
      </span>
    </button>
  )
}

function Gallery({ issue }: { issue: IssueDetail }) {
  const media = useMemo<MediaItem[]>(() => {
    const before: MediaItem[] = issue.media.length
      ? issue.media.map((item) => ({ ...item }))
      : issue.photo_url
        ? [{ url: issue.photo_url, kind: 'photo' }]
        : []
    if (!issue.after_photo_url) return before
    return [...before.map((item) => ({ ...item, label: 'Бұрын' })), { url: issue.after_photo_url, kind: 'photo' as const, label: 'Кейін' }]
  }, [issue])
  const [index, setIndex] = useState(0)
  const [viewer, setViewer] = useState<number | null>(null)
  const active = media[Math.min(index, media.length - 1)]

  if (!active) {
    const Icon = CATEGORY_ICON[issue.category]
    return (
      <div className={styles.noPhoto} style={{ background: CATEGORY_TINT[issue.category] ?? '#5a5658' }}>
        {Icon && <HugeiconsIcon icon={Icon} size={40} strokeWidth={1.5} />}
        <span>Фото жоқ</span>
      </div>
    )
  }

  return (
    <div className={shared.gallery}>
      <div className={shared.stage}>
        {active.kind === 'video' ? (
          <video key={active.url} src={active.url} controls playsInline preload="metadata" />
        ) : (
          <img src={active.url} alt="" />
        )}
        {active.label && <span className={shared.stageLabel}>{active.label}</span>}
        <button className={shared.expand} type="button" aria-label="Толық экранда ашу" onClick={() => setViewer(index)}>
          <HugeiconsIcon icon={FullScreenIcon} size={18} strokeWidth={1.8} />
        </button>
      </div>
      {media.length > 1 && (
        <div className={shared.strip}>
          {media.map((item, position) => (
            <button
              key={item.url}
              className={`${shared.stripItem} ${position === index ? shared.stripActive : ''}`}
              type="button"
              aria-label={`${position + 1}-файл`}
              onClick={() => setIndex(position)}
            >
              {item.kind === 'video' ? <video src={item.url} muted playsInline preload="metadata" /> : <img src={item.url} alt="" />}
              {item.kind === 'video' && (
                <span className={shared.stripPlay}>
                  <HugeiconsIcon icon={PlayIcon} size={14} strokeWidth={2} />
                </span>
              )}
              {item.label && <span className={shared.stripLabel}>{item.label}</span>}
            </button>
          ))}
        </div>
      )}
      {viewer !== null && <MediaViewer items={media} startIndex={viewer} onClose={() => setViewer(null)} />}
    </div>
  )
}

function Timeline({ issue }: { issue: IssueDetail }) {
  return (
    <ol className={shared.timeline}>
      {issue.events.map((event, index) => (
        <li
          key={`${event.created_at}-${index}`}
          className={`${shared.step} ${index === issue.events.length - 1 ? shared.current : ''}`}
        >
          <i className={shared.marker} style={{ background: STATUS_COLOR[event.status] }} />
          <div>
            <p className={shared.stepTitle}>{event.note || event.status_label}</p>
            <p className={shared.stepMeta}>
              {ACTOR[event.actor]} · {formatDate(event.created_at)}
            </p>
          </div>
        </li>
      ))}
    </ol>
  )
}

interface DecisionProps {
  issue: IssueDetail
  meta: Meta | null
  onDone: (message: string) => void
}

function Decision({ issue, meta, onDone }: DecisionProps) {
  const suggested = issue.organization ?? issue.suggested_organization
  const noAi = issue.ai_status === 'failed'
  const [editing, setEditing] = useState(noAi)
  const [rejecting, setRejecting] = useState(false)
  const [category, setCategory] = useState(issue.category)
  const [severity, setSeverity] = useState<string>(issue.severity)
  const [organization, setOrganization] = useState(suggested?.slug ?? '')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const organizationName = meta?.organizations.find((org) => org.slug === organization)?.name ?? suggested?.name ?? '—'
  const reassign = issue.status === 'assigned'

  const run = async (action: () => Promise<unknown>, message: string) => {
    setBusy(true)
    setError('')
    try {
      await action()
      onDone(message)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды')
      setBusy(false)
    }
  }

  const assign = () =>
    run(
      () =>
        api.assign(issue.id, {
          organization_slug: organization,
          category: category !== issue.category ? category : undefined,
          severity: severity !== issue.severity ? severity : undefined,
        }),
      `«${issue.title}» → ${organizationName}`,
    )

  const reject = () => run(() => api.reject(issue.id, reason.trim()), `«${issue.title}» қабылданбады`)

  if (rejecting) {
    return (
      <section className={styles.decision}>
        <h3 className={styles.decisionTitle}>Қабылдамау себебі</h3>
        <div className={styles.reasons}>
          {REASONS.map((item) => (
            <button
              key={item}
              type="button"
              className={`${styles.reason} ${reason === item ? styles.reasonActive : ''}`}
              onClick={() => setReason(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <textarea
          className={styles.textarea}
          rows={2}
          maxLength={1000}
          placeholder="Немесе себебін жазыңыз"
          aria-label="Қабылдамау себебі"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
        {error && <p className={styles.error}>{error}</p>}
        <div className={styles.actions}>
          <button className={styles.danger} type="button" disabled={busy || reason.trim().length < 3} onClick={reject}>
            Қабылдамау
          </button>
          <button className={styles.ghost} type="button" disabled={busy} onClick={() => setRejecting(false)}>
            Бас тарту
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className={styles.decision}>
      <div className={styles.decisionHead}>
        <h3 className={styles.decisionTitle}>{reassign ? 'Басқа мекемеге жіберу' : noAi ? 'Санат пен мекеме' : 'ЖИ ұсынысы'}</h3>
        {issue.ai_confidence !== null && !editing && (
          <span className={styles.confidence}>сенімділік {Math.round(issue.ai_confidence * 100)}%</span>
        )}
      </div>

      {editing ? (
        <div className={styles.edit}>
          <label className={styles.field}>
            <span>Санаты</span>
            <select
              value={category}
              onChange={(event) => {
                setCategory(event.target.value)
                const slug = meta?.categories.find((item) => item.code === event.target.value)?.organization_slug
                if (slug) setOrganization(slug)
              }}
            >
              {meta?.categories.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            <span>Қауіптілігі</span>
            <select value={severity} onChange={(event) => setSeverity(event.target.value)}>
              {meta?.severities.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className={`${styles.field} ${styles.wide}`}>
            <span>Мекеме</span>
            <select value={organization} onChange={(event) => setOrganization(event.target.value)}>
              {meta?.organizations.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : (
        <dl className={shared.facts}>
          <div>
            <dt>Санаты</dt>
            <dd>{meta?.categories.find((item) => item.code === category)?.name ?? issue.category_label}</dd>
          </div>
          <div>
            <dt>Қауіптілігі</dt>
            <dd>
              <i className={shared.dot} style={{ background: SEVERITY_COLOR[severity as keyof typeof SEVERITY_COLOR] }} />
              {meta?.severities.find((item) => item.code === severity)?.name ?? issue.severity_label}
            </dd>
          </div>
          <div className={styles.wideFact}>
            <dt>Жауапты мекеме</dt>
            <dd>{organizationName}</dd>
          </div>
        </dl>
      )}

      {error && <p className={styles.error}>{error}</p>}

      <button className={styles.primary} type="button" disabled={busy || !organization} onClick={assign}>
        {issue.warranty_case ? 'Кепілдік бойынша жіберу' : 'Мекемеге жіберу'}
      </button>
      <div className={styles.actions}>
        {!noAi && (
          <button className={styles.ghost} type="button" disabled={busy || !meta} onClick={() => setEditing((value) => !value)}>
            {editing ? 'Ұсынысқа қайту' : 'Түзету'}
          </button>
        )}
        <button
          className={`${styles.ghost} ${noAi ? styles.wide : ''}`}
          type="button"
          disabled={busy}
          onClick={() => setRejecting(true)}
        >
          Қабылдамау
        </button>
      </div>
    </section>
  )
}

function Repair({ issue }: { issue: IssueDetail }) {
  if (issue.status !== 'resolved') return null
  return (
    <section className={shared.block}>
      <h3 className={shared.blockTitle}>Жөндеу</h3>
      <dl className={shared.facts}>
        {issue.resolved_at && (
          <div>
            <dt>Шешілді</dt>
            <dd>{formatDate(issue.resolved_at)}</dd>
          </div>
        )}
        {issue.warranty_until && (
          <div>
            <dt>Кепілдік</dt>
            <dd>{formatDate(issue.warranty_until).split(' ·')[0]} дейін</dd>
          </div>
        )}
        {issue.contractor && (
          <div className={styles.wideFact}>
            <dt>Мердігер</dt>
            <dd>{issue.contractor}</dd>
          </div>
        )}
        {issue.fix_comment && (
          <div className={styles.wideFact}>
            <dt>{issue.fix_verified ? 'ЖИ растады' : 'ЖИ тексерісі'}</dt>
            <dd>{issue.fix_comment}</dd>
          </div>
        )}
        {issue.resolution_note && (
          <div className={styles.wideFact}>
            <dt>Мекеме жазбасы</dt>
            <dd>{issue.resolution_note}</dd>
          </div>
        )}
      </dl>
    </section>
  )
}

function Detail({
  issue,
  meta,
  action,
  disputeNote,
  onBack,
  onDone,
}: {
  issue: IssueDetail
  meta: Meta | null
  action?: QueueAction
  disputeNote: string
  onBack: () => void
  onDone: (message: string) => void
}) {
  const [warrantyPhoto, setWarrantyPhoto] = useState<string | null>(null)
  const citizenText = issue.reports.find((report) => report.text.trim())?.text
  const canDecide = issue.status === 'new' || issue.status === 'assigned'

  return (
    <article className={shared.detail}>
      <button className={shared.back} type="button" onClick={onBack}>
        <HugeiconsIcon icon={ArrowLeft01Icon} size={18} strokeWidth={2} />
        Кезекке қайту
      </button>

      <div className={styles.compact}>
        <Gallery key={issue.id} issue={issue} />
      </div>

      <header className={shared.head}>
        <div className={styles.chips}>
          <span className={shared.status}>
            <i style={{ background: STATUS_COLOR[issue.status] }} />
            {issue.status_label}
          </span>
          <Badges issue={issue} moderation={!action} />
        </div>
        <h2 className={shared.detailTitle}>{issue.title || 'Шағым'}</h2>
        <p className={shared.date}>
          {formatDate(issue.created_at)} · {issue.reports_count + issue.confirmations_count} адам растады
        </p>
      </header>

      {!action && issue.ai_flagged && issue.ai_flag_reason && (
        <p className={styles.flagNote}>
          <b>ЖИ күмәнданды:</b> {issue.ai_flag_reason}
        </p>
      )}
      {!action && issue.ai_status === 'failed' && <p className={styles.note}>ЖИ бұл шағымды талдай алмады — санат пен мекемені өзіңіз таңдаңыз.</p>}
      {issue.citizen_feedback === 'disputed' && (
        <p className={styles.disputeNote}>{disputeNote}</p>
      )}

      {action ? (
        action(issue, onDone)
      ) : (
        canDecide && (
          <div className={styles.pad}>
            <Decision key={issue.id} issue={issue} meta={meta} onDone={onDone} />
          </div>
        )
      )}

      <Repair issue={issue} />

      {issue.warranty && (
        <div className={styles.pad}>
          <WarrantyCard issue={issue} onOpen={setWarrantyPhoto} />
        </div>
      )}

      {citizenText && (
        <section className={shared.block}>
          <h3 className={shared.blockTitle}>Тұрғын жазды</h3>
          <p className={styles.quote}>{citizenText}</p>
        </section>
      )}

      <section className={shared.block}>
        <h3 className={shared.blockTitle}>Орны</h3>
        <LocationMap lat={issue.lat} lng={issue.lng} color={SEVERITY_COLOR[issue.severity]} />
      </section>

      {issue.formal_text && (
        <details className={styles.more}>
          <summary>ЖИ жазған ресми өтініш</summary>
          <p className={shared.letter}>{issue.formal_text}</p>
        </details>
      )}

      <details className={styles.more}>
        <summary>Тарихы</summary>
        <Timeline issue={issue} />
      </details>

      {warrantyPhoto && (
        <MediaViewer items={[{ url: warrantyPhoto, kind: 'photo' }]} startIndex={0} onClose={() => setWarrantyPhoto(null)} />
      )}
    </article>
  )
}

function ListHead({
  title,
  total,
  meta,
  query,
  onQuery,
  severity,
  onSeverity,
  category,
  onCategory,
}: {
  title: string
  total: number | undefined
  meta: Meta | null
  query: string
  onQuery: (value: string) => void
  severity: string
  onSeverity: (value: string) => void
  category: string
  onCategory: (value: string) => void
}) {
  const [searching, setSearching] = useState(false)
  const [filtering, setFiltering] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const filtered = Boolean(severity || category)

  useEffect(() => {
    if (searching) input.current?.focus()
  }, [searching])

  const popover = useRef<HTMLDivElement>(null)

  const close = () => {
    onQuery('')
    setSearching(false)
  }

  useEffect(() => {
    if (!filtering) return
    const onPointer = (event: PointerEvent) => {
      if (!popover.current?.contains(event.target as Node)) setFiltering(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFiltering(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [filtering])

  return (
    <div className={styles.listHead}>
      {searching ? (
        <div className={styles.headRow}>
          <div className={styles.search}>
            <HugeiconsIcon icon={Search01Icon} size={18} strokeWidth={1.8} />
            <input
              ref={input}
              type="search"
              placeholder="Атауы, мәтіні немесе №"
              aria-label="Іздеу"
              value={query}
              onChange={(event) => onQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') close()
              }}
            />
          </div>
          <button type="button" className={styles.tool} aria-label="Іздеуді жабу" onClick={close}>
            <HugeiconsIcon icon={Cancel01Icon} size={20} strokeWidth={1.8} />
          </button>
        </div>
      ) : (
        <div className={styles.headRow}>
          <h1 className={styles.title}>{title}</h1>
          {total !== undefined && !filtered && !query.trim() && <span className={styles.total}><span className="num">{total}</span></span>}
          <div className={styles.tools}>
            <div className={styles.filterAnchor} ref={popover}>
              <button
                type="button"
                className={`${styles.tool} ${filtering || filtered ? styles.toolActive : ''}`}
                aria-label="Сүзгі"
                aria-expanded={filtering}
                onClick={() => setFiltering((value) => !value)}
              >
                <HugeiconsIcon icon={FilterHorizontalIcon} size={20} strokeWidth={1.8} />
                {filtered && <i className={styles.toolDot} />}
              </button>
              {filtering && (
                <div className={styles.filters} role="dialog" aria-label="Сүзгі">
                  <div className={styles.filterGroup}>
                    <span className={styles.filterLabel}>Қауіптілігі</span>
                    <div className={styles.filterChips}>
                      {[{ code: '', name: 'Барлығы' }, ...[...(meta?.severities ?? [])].reverse()].map((item) => (
                        <button
                          key={item.code || 'all'}
                          type="button"
                          className={`${styles.reason} ${severity === item.code ? styles.reasonActive : ''}`}
                          onClick={() => onSeverity(item.code)}
                        >
                          {item.code && <i className={styles.chipDot} style={{ background: SEVERITY_COLOR[item.code] }} />}
                          {item.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className={styles.filterGroup}>
                    <span className={styles.filterLabel}>Санаты</span>
                    <div className={styles.filterChips}>
                      {[{ code: '', name: 'Барлығы' }, ...(meta?.categories ?? [])].map((item) => (
                        <button
                          key={item.code || 'all'}
                          type="button"
                          className={`${styles.reason} ${category === item.code ? styles.reasonActive : ''}`}
                          onClick={() => onCategory(item.code)}
                        >
                          {item.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              className={styles.tool}
              aria-label="Іздеу"
              onClick={() => {
                setFiltering(false)
                setSearching(true)
              }}
            >
              <HugeiconsIcon icon={Search01Icon} size={20} strokeWidth={1.8} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function ModeratorQueue({
  section,
  title,
  total,
  onChanged,
  load,
  empty,
  action,
  disputeNote = 'Тұрғын мәселе шешілмеген деп қайта ашты. Мекемеге қайта жіберіңіз немесе басқа мекемені таңдаңыз.',
}: {
  section: string
  title: string
  total: number | undefined
  onChanged: () => void
  load?: () => Promise<Issue[]>
  empty?: string
  action?: QueueAction
  disputeNote?: string
}) {
  const desktop = useDesktop()
  const [params, setParams] = useSearchParams()
  const [issues, setIssues] = useState<Issue[] | null>(null)
  const [listError, setListError] = useState(false)
  const [meta, setMeta] = useState<Meta | null>(null)
  const [detail, setDetail] = useState<IssueDetail | null>(null)
  const [detailError, setDetailError] = useState(false)
  const [toast, setToast] = useState('')
  const [version, setVersion] = useState(0)
  const [query, setQuery] = useState('')
  const [severity, setSeverity] = useState('')
  const [category, setCategory] = useState('')

  const visible = useMemo(() => {
    if (!issues) return null
    const needle = query.trim().toLowerCase().replace(/^№/, '')
    return issues.filter(
      (issue) =>
        (!severity || issue.severity === severity) &&
        (!category || issue.category === category) &&
        (!needle ||
          String(issue.id) === needle ||
          `${issue.title} ${issue.category_label} ${issue.address}`.toLowerCase().includes(needle)),
    )
  }, [issues, query, severity, category])

  const paramId = Number(params.get('id')) || null
  const selectedId = paramId ?? (desktop ? visible?.[0]?.id ?? null : null)

  const select = useCallback(
    (id: number | null) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          if (id === null) next.delete('id')
          else next.set('id', String(id))
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  useEffect(() => {
    if (desktop && paramId === null && visible?.[0]) select(visible[0].id)
  }, [desktop, paramId, visible, select])

  useEffect(() => {
    api.meta().then(setMeta).catch(() => setMeta(null))
  }, [])

  useEffect(() => {
    let active = true
    setListError(false)
    ;(load ? load() : api.moderationIssues(QUERIES[section as QueueSection]))
      .then((items) => {
        if (!active) return
        setIssues(section === 'ai_failed' ? items.filter((item) => item.ai_status === 'failed') : items)
      })
      .catch(() => active && setListError(true))
    return () => {
      active = false
    }
  }, [section, version])

  useEffect(() => {
    setIssues(null)
  }, [section])

  useEffect(() => {
    if (selectedId === null) {
      setDetail(null)
      return
    }
    let active = true
    setDetailError(false)
    api
      .getIssue(selectedId)
      .then((data) => active && setDetail(data))
      .catch(() => active && setDetailError(true))
    return () => {
      active = false
    }
  }, [selectedId, version])

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') setVersion((value) => value + 1)
    }, 20000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const onDone = (message: string) => {
    const position = issues?.findIndex((item) => item.id === selectedId) ?? -1
    const remaining = issues?.filter((item) => item.id !== selectedId) ?? []
    const next = desktop ? remaining[Math.min(Math.max(position, 0), remaining.length - 1)] : undefined
    setIssues(remaining)
    setToast(message)
    select(next ? next.id : null)
    setVersion((value) => value + 1)
    onChanged()
  }

  const showList = desktop || selectedId === null
  const showDetail = desktop || selectedId !== null
  const current = detail && detail.id === selectedId ? detail : null

  return (
    <div className={`${styles.layout} ${selectedId !== null ? shared.detailOpen : ''}`}>
      {showList && (
        <section className={`${shared.card} ${styles.full} ${styles.listCard}`} aria-label="Шағымдар кезегі">
          <ListHead
            title={title}
            total={total}
            meta={meta}
            query={query}
            onQuery={setQuery}
            severity={severity}
            onSeverity={setSeverity}
            category={category}
            onCategory={setCategory}
          />
          <div className={styles.listBody}>
          {listError ? (
            <div className={shared.empty}>
              <p>Кезекті жүктеу мүмкін болмады</p>
              <button className={styles.ghost} type="button" onClick={() => setVersion((value) => value + 1)}>
                Қайталау
              </button>
            </div>
          ) : issues === null ? (
            <div className={shared.list}>
              {[0, 1, 2, 3].map((index) => (
                <div key={index} className={shared.skeleton} />
              ))}
            </div>
          ) : issues.length === 0 ? (
            <div className={shared.empty}>
              <p>{empty ?? EMPTY[section as QueueSection]}</p>
            </div>
          ) : visible!.length === 0 ? (
            <div className={shared.empty}>
              <p>Ештеңе табылмады</p>
            </div>
          ) : (
            <ul className={shared.list}>
              {visible!.map((issue) => (
                <li key={issue.id}>
                  <Row issue={issue} active={issue.id === selectedId} moderation={!action} onClick={() => select(issue.id)} />
                </li>
              ))}
            </ul>
          )}
          </div>
        </section>
      )}

      {showDetail && (
        <section className={`${shared.card} ${styles.full} ${shared.detailCard}`}>
          {selectedId === null ? (
            <div className={shared.empty}>{issues?.length ? <p>Шағымды таңдаңыз</p> : null}</div>
          ) : detailError ? (
            <div className={shared.empty}>
              <p>Шағымды ашу мүмкін болмады</p>
              <button className={styles.ghost} type="button" onClick={() => setVersion((value) => value + 1)}>
                Қайталау
              </button>
            </div>
          ) : !current ? (
            <div className={shared.loading} aria-busy="true" />
          ) : (
            <Detail
              key={current.id}
              issue={current}
              meta={meta}
              action={action}
              disputeNote={disputeNote}
              onBack={() => select(null)}
              onDone={onDone}
            />
          )}
        </section>
      )}

      {toast && (
        <div className={styles.toast} role="status">
          {toast}
        </div>
      )}
    </div>
  )
}
