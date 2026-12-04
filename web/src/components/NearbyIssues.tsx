import { Alert02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useMemo } from 'react'
import type { Issue } from '../api/types'
import { CATEGORY_ICON, CATEGORY_TINT } from './issueVisuals'
import styles from './NearbyIssues.module.css'

const SEVERITY_COLOR = { high: '#FF5C5C', medium: '#FF9F43', low: '#F5D547' } as const

function distance(a: [number, number], b: [number, number]): number {
  const rad = Math.PI / 180
  const dLat = (b[0] - a[0]) * rad
  const dLng = (b[1] - a[1]) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.sqrt(h))
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)} м`
  return `${(meters / 1000).toFixed(1).replace('.', ',')} км`
}

interface NearbyIssuesProps {
  issues: Issue[]
  origin: [number, number]
  located: boolean
  onSelect: (issue: Issue) => void
}

export default function NearbyIssues({ issues, origin, located, onSelect }: NearbyIssuesProps) {
  const items = useMemo(
    () =>
      issues
        .filter((issue) => issue.status !== 'resolved' && issue.status !== 'rejected')
        .map((issue) => ({ issue, meters: distance(origin, [issue.lat, issue.lng]) }))
        .sort((a, b) => a.meters - b.meters)
        .slice(0, 3),
    [issues, origin],
  )

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <h2 className={styles.title}>Жақын маңда</h2>
        <span className={styles.hint}>{located ? 'Сізден' : 'Орталықтан'}</span>
      </div>
      {items.length === 0 ? (
        <p className={styles.muted}>Жақын маңда ашық мәселе жоқ</p>
      ) : (
        <ul className={styles.list}>
          {items.map(({ issue, meters }) => (
            <li key={issue.id}>
              <button className={styles.row} type="button" onClick={() => onSelect(issue)}>
                {issue.photo_url ? (
                  <img className={styles.thumb} src={issue.photo_url} alt="" loading="lazy" />
                ) : (
                  <span
                    className={`${styles.thumb} ${styles.thumbEmpty}`}
                    style={{ '--tint': CATEGORY_TINT[issue.category] ?? '#6a6668' } as React.CSSProperties}
                  >
                    <HugeiconsIcon icon={CATEGORY_ICON[issue.category] ?? Alert02Icon} size={20} strokeWidth={1.6} />
                  </span>
                )}
                <span className={styles.body}>
                  <span className={styles.name}>{issue.title}</span>
                  <span className={styles.meta}>
                    <i style={{ background: SEVERITY_COLOR[issue.severity] }} />
                    {issue.reports_count + issue.confirmations_count} адам растады
                  </span>
                </span>
                <span className={styles.distance}>{formatDistance(meters)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
