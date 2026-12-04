import { ArrowLeft01Icon, Logout01Icon, Mail01Icon, UserGroupIcon, UserIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { api } from '../api/client'
import type { Me, StaffNotifications } from '../api/types'
import styles from './StaffHeader.module.css'

function ago(value: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 60000))
  if (minutes < 1) return 'жаңа ғана'
  if (minutes < 60) return `${minutes} мин бұрын`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} сағ бұрын`
  return `${Math.round(hours / 24)} күн бұрын`
}

function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) close()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, close])
  return ref
}

function Inbox({ onOpenIssue }: { onOpenIssue: (id: number) => void }) {
  const [data, setData] = useState<StaffNotifications | null>(null)
  const [open, setOpen] = useState(false)
  const ref = useDismiss(open, () => setOpen(false))

  useEffect(() => {
    let active = true
    const load = () => {
      if (document.visibilityState !== 'visible') return
      api
        .staffNotifications()
        .then((value) => active && setData(value))
        .catch(() => undefined)
    }
    load()
    const timer = window.setInterval(load, 20000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [])

  const toggle = () => {
    const next = !open
    setOpen(next)
    if (next && data?.unread) {
      api.readStaffNotifications().catch(() => undefined)
      setData({ ...data, unread: 0 })
    }
    if (!next && data) setData({ ...data, items: data.items.map((item) => ({ ...item, is_read: true })) })
  }

  return (
    <div className={styles.anchor} ref={ref}>
      <button
        type="button"
        className={`${styles.icon} ${open ? styles.iconActive : ''}`}
        aria-label={data?.unread ? `Хабарламалар, ${data.unread} жаңа` : 'Хабарламалар'}
        aria-expanded={open}
        onClick={toggle}
      >
        <HugeiconsIcon icon={Mail01Icon} size={22} strokeWidth={1.8} />
        {Boolean(data?.unread) && (
          <span className={styles.count}>
            <span className="num">{data!.unread > 9 ? '9+' : data!.unread}</span>
          </span>
        )}
      </button>
      {open && (
        <div className={styles.panel} role="dialog" aria-label="Хабарламалар">
          <p className={styles.panelTitle}>Хабарламалар</p>
          {!data ? (
            <p className={styles.empty}>Жүктелуде…</p>
          ) : data.items.length === 0 ? (
            <p className={styles.empty}>Әзірге хабарлама жоқ</p>
          ) : (
            <ul className={styles.list}>
              {data.items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={styles.item}
                    onClick={() => {
                      setOpen(false)
                      onOpenIssue(item.issue_id)
                    }}
                  >
                    {!item.is_read && <i className={styles.unread} />}
                    <span className={styles.message}>{item.message}</span>
                    <span className={styles.time}>{ago(item.created_at)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

function Account({ me, onProfile, onLogout }: { me: Me; onProfile: () => void; onLogout: () => void }) {
  const [open, setOpen] = useState(false)
  const ref = useDismiss(open, () => setOpen(false))
  const navigate = useNavigate()
  const location = useLocation()
  const name = me.full_name || me.email

  return (
    <div className={styles.anchor} ref={ref}>
      <button
        type="button"
        className={styles.avatar}
        aria-label="Аккаунт"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {me.avatar_url ? <img src={me.avatar_url} alt="" /> : name.trim().charAt(0).toUpperCase()}
      </button>
      {open && (
        <div className={`${styles.panel} ${styles.menu}`} role="menu">
          <div className={styles.who}>
            <b>{name}</b>
            <span>{me.email}</span>
          </div>
          <button
            type="button"
            role="menuitem"
            className={styles.menuItem}
            onClick={() => {
              setOpen(false)
              onProfile()
            }}
          >
            <HugeiconsIcon icon={UserIcon} size={18} strokeWidth={1.8} />
            Профиль
          </button>
          {me.role === 'admin' && location.pathname !== '/admin' && (
            <button
              type="button"
              role="menuitem"
              className={styles.menuItem}
              onClick={() => {
                setOpen(false)
                navigate('/admin')
              }}
            >
              <HugeiconsIcon icon={UserGroupIcon} size={18} strokeWidth={1.8} />
              Әкімші панелі
            </button>
          )}
          <button type="button" role="menuitem" className={`${styles.menuItem} ${styles.danger}`} onClick={onLogout}>
            <HugeiconsIcon icon={Logout01Icon} size={18} strokeWidth={1.8} />
            Шығу
          </button>
        </div>
      )}
    </div>
  )
}

export interface StaffHeaderEnd {
  me: Me
  onProfile: () => void
  onLogout: () => void
  onOpenIssue: (id: number) => void
}

export function HeaderEnd({ me, onProfile, onLogout, onOpenIssue }: StaffHeaderEnd) {
  return (
    <>
      <Inbox onOpenIssue={onOpenIssue} />
      <Account me={me} onProfile={onProfile} onLogout={onLogout} />
    </>
  )
}

export default function StaffHeader({
  title,
  total,
  tools,
  replace,
  end,
  onBack,
}: {
  onBack?: () => void
  title?: string
  total?: number
  tools?: ReactNode
  replace?: ReactNode
  end: ReactNode
}) {
  return (
    <header className={styles.bar}>
      {replace ?? (
        <>
          {onBack && (
            <button type="button" className={`${styles.icon} ${styles.back}`} aria-label="Артқа" onClick={onBack}>
              <HugeiconsIcon icon={ArrowLeft01Icon} size={24} strokeWidth={2} />
            </button>
          )}
          <h1 className={styles.title}>{title}</h1>
          {total !== undefined && (
            <span className={styles.total}>
              <span className="num">{total}</span>
            </span>
          )}
          <div className={styles.tools}>{tools}</div>
        </>
      )}
      <div className={styles.end}>{end}</div>
    </header>
  )
}

export const headerStyles = styles
