import { Alert02Icon, ArrowRight01Icon, Camera01Icon, CheckmarkCircle02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Link } from 'react-router'
import type { Issue } from '../api/types'
import { CATEGORY_ICON, CATEGORY_TINT } from './issueVisuals'
import styles from './LatestReport.module.css'

const STEPS = [
  { status: 'new', label: 'Қабылданды' },
  { status: 'assigned', label: 'Мекемеде' },
  { status: 'in_progress', label: 'Жұмыста' },
  { status: 'resolved', label: 'Орындалды' },
]

const MONTHS = ['қаң', 'ақп', 'нау', 'сәу', 'мам', 'мау', 'шіл', 'там', 'қыр', 'қаз', 'қар', 'жел']

function formatDate(value: string): string {
  const date = new Date(value)
  return `${date.getDate()} ${MONTHS[date.getMonth()]}, ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function Placeholder({ issue }: { issue: Issue }) {
  return (
    <span
      className={`${styles.photo} ${styles.placeholder}`}
      style={{ '--tint': CATEGORY_TINT[issue.category] ?? '#6a6668' } as React.CSSProperties}
    >
      <HugeiconsIcon icon={CATEGORY_ICON[issue.category] ?? Alert02Icon} size={32} strokeWidth={1.5} />
    </span>
  )
}

interface LatestReportProps {
  issues: Issue[]
  onSelect: (issue: Issue) => void
}

export default function LatestReport({ issues, onSelect }: LatestReportProps) {
  const issue = issues.reduce<Issue | null>(
    (latest, item) => (!latest || item.created_at > latest.created_at ? item : latest),
    null,
  )

  if (!issue) {
    return (
      <div className={`${styles.wrap} ${styles.empty}`}>
        <h2 className={styles.title}>Соңғы шағымым</h2>
        <p className={styles.muted}>Сіз әлі шағым жібермедіңіз. Мәселені суретке түсіріңіз — қалғанын ЖИ анықтайды.</p>
        <Link to="/report" className={styles.cta}>
          <HugeiconsIcon icon={Camera01Icon} size={20} strokeWidth={1.8} />
          Шағым жіберу
        </Link>
      </div>
    )
  }

  const resolved = issue.status === 'resolved'
  const rejected = issue.status === 'rejected'
  const current = STEPS.findIndex((step) => step.status === issue.status)

  return (
    <button className={styles.wrap} type="button" onClick={() => onSelect(issue)}>
      <span className={styles.head}>
        <span className={styles.title}>Соңғы шағымым</span>
        <span className={styles.more}>
          Картада
          <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2} />
        </span>
      </span>

      <span className={`${styles.media} ${resolved && issue.after_photo_url ? styles.pair : ''}`}>
        {issue.photo_url ? (
          <span className={styles.frame}>
            <img className={styles.photo} src={issue.photo_url} alt="" loading="lazy" />
            {resolved && issue.after_photo_url && <span className={styles.tag}>Бұрын</span>}
          </span>
        ) : (
          <span className={styles.frame}>
            <Placeholder issue={issue} />
          </span>
        )}
        {resolved && issue.after_photo_url && (
          <span className={styles.frame}>
            <img className={styles.photo} src={issue.after_photo_url} alt="" loading="lazy" />
            <span className={`${styles.tag} ${styles.tagDone}`}>Кейін</span>
          </span>
        )}
      </span>

      <span className={styles.info}>
        <span className={styles.name}>{issue.title}</span>
        <span className={styles.meta}>
          {issue.category_label}
          {issue.organization ? ` · ${issue.organization.name}` : ''}
        </span>
        <span className={styles.meta}>{formatDate(issue.created_at)}</span>
      </span>

      {resolved ? (
        <span className={styles.done}>
          <HugeiconsIcon icon={CheckmarkCircle02Icon} size={20} strokeWidth={2} />
          <span>
            Орындалды
            {issue.resolved_at && <small>{formatDate(issue.resolved_at)}</small>}
          </span>
        </span>
      ) : rejected ? (
        <span className={styles.rejected}>Қабылданбады</span>
      ) : (
        <span className={styles.steps}>
          {STEPS.map((step, index) => (
            <span
              key={step.status}
              className={`${styles.step} ${index <= current ? styles.stepOn : ''} ${index === current ? styles.stepNow : ''}`}
            >
              <i />
              {step.label}
            </span>
          ))}
        </span>
      )}
    </button>
  )
}
