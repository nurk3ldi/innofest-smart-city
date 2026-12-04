import {
  Alert02Icon,
  ArrowDown01Icon,
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  Copy01Icon,
  InformationCircleIcon,
  Location01Icon,
  Share08Icon,
  MoreHorizontalIcon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../api/client'
import { CATEGORY_ICON, CATEGORY_TINT } from './issueVisuals'
import type { Issue, Severity } from '../api/types'
import { useReporterId } from '../hooks/useReporterId'
import styles from './IssueTable.module.css'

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

function SeverityFilter({ value, onChange }: { value: 'all' | Severity; onChange: (value: 'all' | Severity) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const current = FILTERS.find((item) => item.value === value)

  return (
    <div className={styles.filter} ref={ref}>
      <button
        className={`${styles.select} ${open ? styles.selectOpen : ''}`}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((state) => !state)}
      >
        {value !== 'all' && <i className={styles.dot} style={{ background: SEVERITY_COLOR[value] }} />}
        {value === 'all' ? 'Маңыздылық' : current?.label}
        <HugeiconsIcon className={styles.chevron} icon={ArrowDown01Icon} size={18} strokeWidth={2} />
      </button>
      {open && (
        <div className={styles.dropdown} role="listbox">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              className={`${styles.menuItem} ${item.value === value ? styles.selected : ''}`}
              type="button"
              role="option"
              aria-selected={item.value === value}
              onClick={() => {
                onChange(item.value)
                setOpen(false)
              }}
            >
              <i
                className={styles.dot}
                style={{ background: item.value === 'all' ? 'rgb(255 255 255 / 0.5)' : SEVERITY_COLOR[item.value] }}
              />
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

interface IssueTableProps {
  issues: Issue[]
  onSelect: (issue: Issue) => void
  onChanged: () => void
}

interface MenuProps {
  issue: Issue
  up: boolean
  onSelect: (issue: Issue) => void
  onChanged: () => void
  onClose: () => void
  notify: (message: string) => void
}

function RowMenu({ issue, up, onSelect, onChanged, onClose, notify }: MenuProps) {
  const reporterId = useReporterId()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      const trigger = (event.target as HTMLElement).closest('[data-menu-trigger]')
      if (!ref.current?.contains(event.target as Node) && !trigger) onClose()
    }
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  const run = (action: () => Promise<void> | void) => async () => {
    onClose()
    try {
      await action()
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : 'Қате орын алды')
    }
  }

  const copy = async (text: string, message: string) => {
    await navigator.clipboard.writeText(text)
    notify(message)
  }

  const items = [
    { icon: Location01Icon, label: 'Картадан көрсету', action: () => onSelect(issue) },
    { icon: InformationCircleIcon, label: 'Толығырақ', action: () => onSelect(issue) },
    {
      icon: Copy01Icon,
      label: 'Ресми өтінішті көшіру',
      action: async () => {
        const detail = await api.getIssue(issue.id)
        if (!detail.formal_text) return notify('Ресми мәтін әлі дайын емес')
        await copy(detail.formal_text, 'Ресми өтініш көшірілді')
      },
    },
    {
      icon: Share08Icon,
      label: 'Бөлісу',
      action: async () => {
        const url = `${window.location.origin}/home?issue=${issue.id}`
        if (navigator.share) {
          try {
            await navigator.share({ title: issue.title, text: issue.summary, url })
          } catch {
            return
          }
        } else await copy(url, 'Сілтеме көшірілді')
      },
    },
    ...(issue.status === 'resolved'
      ? [
          {
            icon: CheckmarkCircle02Icon,
            label: 'Шешілгенін растау',
            action: async () => {
              await api.feedback(issue.id, reporterId, true)
              notify('Рахмет, расталды')
              onChanged()
            },
          },
          {
            icon: CancelCircleIcon,
            label: 'Шешілмеген деп белгілеу',
            danger: true,
            action: async () => {
              await api.feedback(issue.id, reporterId, false)
              notify('Өтініш қайта мекемеге жіберілді')
              onChanged()
            },
          },
        ]
      : []),
  ]

  return (
    <div className={`${styles.menu} ${up ? styles.menuUp : ''}`} ref={ref} role="menu">
      {items.map((item, index) => (
        <button
          key={item.label}
          className={`${styles.menuItem} ${'danger' in item && item.danger ? styles.danger : ''} ${index === 4 ? styles.split : ''}`}
          type="button"
          role="menuitem"
          onClick={run(item.action)}
        >
          <HugeiconsIcon icon={item.icon} size={18} strokeWidth={1.8} />
          {item.label}
        </button>
      ))}
    </div>
  )
}

export default function IssueTable({ issues, onSelect, onChanged }: IssueTableProps) {
  const [severity, setSeverity] = useState<'all' | Severity>('all')
  const [menuId, setMenuId] = useState<number | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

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
        <SeverityFilter value={severity} onChange={setSeverity} />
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
          {rows.map((issue, rowIndex) => {
            const resolved = issue.status === 'resolved'
            const color = resolved ? RESOLVED_COLOR : SEVERITY_COLOR[issue.severity]
            const icon = CATEGORY_ICON[issue.category] ?? Alert02Icon
            return (
              <li key={issue.id} className={styles.item}>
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
                  <span />
                </button>
                <button
                  className={`${styles.more} ${menuId === issue.id ? styles.moreOpen : ''}`}
                  type="button"
                  aria-label="Әрекеттер"
                  aria-haspopup="menu"
                  aria-expanded={menuId === issue.id}
                  data-menu-trigger
                  onClick={() => setMenuId((current) => (current === issue.id ? null : issue.id))}
                >
                  <HugeiconsIcon icon={MoreHorizontalIcon} size={20} strokeWidth={2} />
                </button>
                {menuId === issue.id && (
                  <RowMenu
                    issue={issue}
                    up={rows.length > 2 && rowIndex >= rows.length - 2}
                    onSelect={onSelect}
                    onChanged={onChanged}
                    onClose={() => setMenuId(null)}
                    notify={setToast}
                  />
                )}
              </li>
            )
          })}
        </ul>
      )}

      {toast && (
        <div className={styles.toast} role="status">
          {toast}
        </div>
      )}
    </div>
  )
}
