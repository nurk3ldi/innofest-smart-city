import { Logout01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import type { ComponentProps } from 'react'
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
  userName: string
  onLogout: () => void
  onProfile: () => void
}

export default function StaffSidebar({ groups, active, onSelect, userName, onLogout, onProfile }: StaffSidebarProps) {
  return (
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

      <div className={styles.bottom}>
        <button
          type="button"
          className={`${styles.avatar} ${active === 'profile' ? styles.avatarActive : ''}`}
          aria-label="Профиль"
          aria-current={active === 'profile' ? 'page' : undefined}
          onClick={onProfile}
        >
          {userName.trim().charAt(0).toUpperCase() || '?'}
          <span className={styles.tip} role="presentation">
            Профиль
          </span>
        </button>
        <button type="button" className={styles.item} aria-label="Шығу" onClick={onLogout}>
          <HugeiconsIcon icon={Logout01Icon} size={22} strokeWidth={1.8} />
          <span className={styles.tip} role="presentation">
            Шығу
          </span>
        </button>
      </div>
    </aside>
  )
}
