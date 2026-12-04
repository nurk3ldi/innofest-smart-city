import { Cancel01Icon, Menu01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { type ComponentProps, useEffect, useState } from 'react'
import { Link } from 'react-router'
import Logo from './Logo'
import styles from './StaffSidebar.module.css'

type IconSvgElement = NonNullable<ComponentProps<typeof HugeiconsIcon>['icon']>

export interface SidebarItem {
  key: string
  label: string
  icon: IconSvgElement
  count?: number
  accent?: string
}

interface StaffSidebarProps {
  groups: SidebarItem[][]
  active: string
  onSelect: (key: string) => void
}

export default function StaffSidebar({ groups, active, onSelect }: StaffSidebarProps) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    const close = () => window.innerWidth >= 900 && setOpen(false)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', close)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', close)
    }
  }, [open])

  const unread = groups.flat().reduce((sum, item) => sum + (item.count ?? 0), 0)

  return (
    <>
    <header className={styles.bar}>
      <Link to="/" className={styles.barBrand}>
        <Logo className={styles.barLogo} />
        Snappo
      </Link>
      <button
        type="button"
        className={styles.menuButton}
        aria-label="Мәзір"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <HugeiconsIcon icon={Menu01Icon} size={22} strokeWidth={1.8} />
        {unread > 0 && <i className={styles.menuDot} aria-hidden="true" />}
      </button>
    </header>

    <div className={`${styles.overlay} ${open ? styles.overlayOpen : ''}`} onClick={() => setOpen(false)} aria-hidden="true" />
    <aside className={`${styles.drawer} ${open ? styles.drawerOpen : ''}`} aria-label="Бөлімдер" aria-hidden={!open} inert={!open}>
      <div className={styles.drawerTop}>
        <Link to="/" className={styles.barBrand} onClick={() => setOpen(false)}>
          <Logo className={styles.barLogo} />
          Snappo
        </Link>
        <button type="button" className={styles.menuButton} aria-label="Жабу" onClick={() => setOpen(false)}>
          <HugeiconsIcon icon={Cancel01Icon} size={20} strokeWidth={1.8} />
        </button>
      </div>
      <nav className={styles.drawerNav}>
        {groups.map((group, index) => (
          <div key={index} className={styles.drawerGroup}>
            {group.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`${styles.row} ${active === item.key ? styles.rowActive : ''}`}
                aria-current={active === item.key ? 'page' : undefined}
                onClick={() => {
                  setOpen(false)
                  onSelect(item.key)
                }}
              >
                <HugeiconsIcon icon={item.icon} size={22} strokeWidth={1.8} />
                <span className={styles.rowLabel}>{item.label}</span>
                {Boolean(item.count) && (
                  <span className={styles.rowCount} style={item.accent ? { background: item.accent, color: '#141315' } : undefined}>
                    <span className="num">{item.count! > 99 ? '99+' : item.count}</span>
                  </span>
                )}
              </button>
            ))}
          </div>
        ))}
      </nav>
    </aside>

    <aside className={styles.rail} aria-label="Бөлімдер">
      <Link to="/" className={styles.brand} aria-label="Snappo">
        <Logo className={styles.logo} />
      </Link>

      <nav className={styles.nav}>
        {groups.map((group, index) => (
          <div key={index} className={styles.group}>
            {group.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`${styles.item} ${active === item.key ? styles.active : ''}`}
                aria-label={item.count ? `${item.label}, ${item.count}` : item.label}
                aria-current={active === item.key ? 'page' : undefined}
                onClick={() => onSelect(item.key)}
              >
                <HugeiconsIcon icon={item.icon} size={22} strokeWidth={1.8} />
                {Boolean(item.count) && (
                  <span className={styles.count} style={item.accent ? { background: item.accent, color: '#141315' } : undefined}>
                    <span className="num">{item.count! > 99 ? '99+' : item.count}</span>
                  </span>
                )}
                <span className={styles.tip} role="presentation">
                  {item.label}
                </span>
              </button>
            ))}
          </div>
        ))}
      </nav>
    </aside>
    </>
  )
}
