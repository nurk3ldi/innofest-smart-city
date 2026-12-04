import {
  Alert02Icon,
  ArrowDown01Icon,
  Bus01Icon,
  BulbIcon,
  Delete02Icon,
  DropletIcon,
  FireIcon,
  MoreHorizontalIcon,
  RoadIcon,
  Tree01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useMemo, useState } from 'react'
import type { Issue, Severity } from '../api/types'
import styles from './IssueTable.module.css'

const CATEGORY_ICON: Record<string, typeof RoadIcon> = {
  road: RoadIcon,
  lighting: BulbIcon,
  waste: Delete02Icon,
  water: DropletIcon,
  heating: FireIcon,
  greenery: Tree01Icon,
  transport: Bus01Icon,
  hazard: Alert02Icon,
}

const CATEGORY_TINT: Record<string, string> = {
  road: '#8a6a52',
  lighting: '#8a7c48',
  waste: '#5f7350',
  water: '#4f6c86',
  heating: '#8a5448',
  greenery: '#4e7a5a',
  transport: '#5a5f86',
  hazard: '#86504f',
}

const SEVERITY_COLOR: Record<Severity, string> = {
  high: '#FF5C5C',
  medium: '#FF9F43',
  low: '#F5D547',
}

const RESOLVED_COLOR = '#3DD68C'

const FILTERS: { value: 'all' | Severity; label: string }[] = [
  { value: 'all', label: 'Барлығы' },
  { value: 'high', label: 'Жоғары' },
  { value: 'medium', label: 'Орташа' },
  { value: 'low', label: 'Төмен' },
]

function wave(seed: number): string {
  const points = Array.from({ length: 7 }, (_, index) => {
    const value = Math.sin(seed * 1.7 + index * 1.3) * 0.6 + Math.sin(seed * 0.9 + index * 2.1) * 0.4
    return [index * 15, 14 - value * 10] as const
  })
  return points.reduce((path, [x, y], index) => {
    if (index === 0) return `M${x} ${y}`
    const [px, py] = points[index - 1]
    const mx = (px + x) / 2
    return `${path} C${mx} ${py} ${mx} ${y} ${x} ${y}`
  }, '')
}

interface IssueTableProps {
  issues: Issue[]
  onSelect: (issue: Issue) => void
}

export default function IssueTable({ issues, onSelect }: IssueTableProps) {
  const [severity, setSeverity] = useState<'all' | Severity>('all')

  const rows = useMemo(
    () =>
      issues
        .filter((issue) => severity === 'all' || issue.severity === severity)
        .toSorted((a, b) => b.priority - a.priority),
    [issues, severity],
  )

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <h2 className={styles.title}>Менің өтініштерім</h2>
        <label className={styles.filter}>
          <select
            className={styles.select}
            value={severity}
            onChange={(event) => setSeverity(event.target.value as 'all' | Severity)}
            aria-label="Маңыздылық"
          >
            {FILTERS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.value === 'all' ? 'Маңыздылық' : item.label}
              </option>
            ))}
          </select>
          <HugeiconsIcon className={styles.chevron} icon={ArrowDown01Icon} size={18} strokeWidth={2} />
        </label>
      </div>

      <div className={styles.columns}>
        <span>Өтініш</span>
        <span>Расталды</span>
        <span>Күйі</span>
        <span />
        <span />
      </div>

      {rows.length === 0 ? (
        <p className={styles.empty}>Өтініш жоқ</p>
      ) : (
        <ul className={styles.list}>
          {rows.map((issue) => {
            const resolved = issue.status === 'resolved'
            const color = resolved ? RESOLVED_COLOR : SEVERITY_COLOR[issue.severity]
            const icon = CATEGORY_ICON[issue.category] ?? Alert02Icon
            return (
              <li key={issue.id}>
                <button className={styles.row} type="button" onClick={() => onSelect(issue)}>
                  <span className={styles.issue}>
                    {issue.photo_url ? (
                      <img className={styles.thumb} src={issue.photo_url} alt="" loading="lazy" />
                    ) : (
                      <span
                        className={`${styles.thumb} ${styles.placeholder}`}
                        style={{ '--tint': CATEGORY_TINT[issue.category] ?? '#6a6668' } as React.CSSProperties}
                      >
                        <HugeiconsIcon icon={icon} size={30} strokeWidth={1.6} />
                      </span>
                    )}
                    <span className={styles.text}>
                      <span className={styles.name}>{issue.title}</span>
                      <span className={styles.meta}>
                        <span className={styles.catIcon}>
                          <HugeiconsIcon icon={icon} size={12} strokeWidth={2} />
                        </span>
                        {issue.category_label}
                      </span>
                    </span>
                  </span>
                  <span className={styles.cell}>
                    <i className={styles.dot} style={{ background: color }} />
                    {issue.reports_count + issue.confirmations_count} адам
                  </span>
                  <span className={styles.cell}>
                    <i className={styles.dot} style={{ background: resolved ? RESOLVED_COLOR : '#fff' }} />
                    {issue.status_label}
                  </span>
                  <svg className={styles.wave} viewBox="-2 0 94 28" aria-hidden="true">
                    <path d={wave(issue.id)} stroke={color} />
                  </svg>
                  <span className={styles.more}>
                    <HugeiconsIcon icon={MoreHorizontalIcon} size={20} strokeWidth={2} />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
