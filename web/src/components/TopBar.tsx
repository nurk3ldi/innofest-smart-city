import { Cancel01Icon, Menu01Icon, UserIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink } from 'react-router'
import Logo from './Logo'
import Notifications from './Notifications'
import CitizenAccount from './CitizenAccount'
import InstallApp from './InstallApp'
import ThemeSwitch from './ThemeSwitch'
import styles from './TopBar.module.css'

const NAV_ITEMS = [
  { to: '/home', label: 'Басты бет' },
  { to: '/report', label: 'Шағым жіберу' },
  { to: '/my', label: 'Менің шағымдарым' },
]

export default function TopBar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(() => window.scrollY > 0)
  const [profileAt, setProfileAt] = useState<{ top: number; right: number } | null>(null)
  const profileOpen = profileAt !== null
  const profileRef = useRef<HTMLDivElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const setProfileOpen = (open: boolean) => {
    const rect = profileRef.current?.getBoundingClientRect()
    setProfileAt(open && rect ? { top: rect.bottom + 12, right: window.innerWidth - rect.right } : null)
  }

  useEffect(() => {
    if (!profileOpen) return
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node
      if (!profileRef.current?.contains(target) && !popoverRef.current?.contains(target)) setProfileAt(null)
    }
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setProfileAt(null)
    const close = () => setProfileAt(null)
    document.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', close)
    }
  }, [profileOpen])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 0)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const linkClass = ({ isActive }: { isActive: boolean }) => `${styles.link} ${isActive ? styles.active : ''}`

  return (
    <>
      <div className={`${styles.shell} ${scrolled ? styles.scrolled : ''}`}>
      <header className={styles.bar}>
        <Link to="/" className={styles.brand} aria-label="Snappo, басты бет">
          <Logo className={styles.logo} />
          Snappo
        </Link>

        <nav className={styles.nav} aria-label="Негізгі мәзір">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} viewTransition className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className={styles.actions}>
          <Notifications buttonClass={`${styles.round} ${styles.plain}`} />
          <div className={styles.anchor} ref={profileRef}>
            <button
              className={`${styles.round} ${styles.avatar}`}
              type="button"
              aria-label="Профиль"
              aria-expanded={profileOpen}
              onClick={() => setProfileOpen(!profileOpen)}
            >
              <HugeiconsIcon icon={UserIcon} size={20} strokeWidth={1.8} />
            </button>
            {profileAt &&
              createPortal(
                <div ref={popoverRef} className={styles.popover} style={{ top: profileAt.top, right: profileAt.right }}>
                  <CitizenAccount onNavigate={() => setProfileAt(null)} />
                  <ThemeSwitch />
                  <InstallApp />
                </div>,
                document.body,
              )}
          </div>
          <button
          className={`${styles.round} ${styles.menu}`}
          type="button"
          aria-label="Мәзір"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
        >
          <HugeiconsIcon icon={Menu01Icon} size={22} strokeWidth={1.8} />
          </button>
        </div>
      </header>
      </div>

      <div
        className={`${styles.overlay} ${menuOpen ? styles.overlayOpen : ''}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />
      <aside className={`${styles.drawer} ${menuOpen ? styles.drawerOpen : ''}`} aria-hidden={!menuOpen} inert={!menuOpen}>
        <div className={styles.drawerTop}>
          <button className={styles.round} type="button" aria-label="Профиль">
            <HugeiconsIcon icon={UserIcon} size={20} strokeWidth={1.8} />
          </button>
          <button className={styles.round} type="button" aria-label="Жабу" onClick={() => setMenuOpen(false)}>
            <HugeiconsIcon icon={Cancel01Icon} size={20} strokeWidth={1.8} />
          </button>
        </div>
        <nav className={styles.drawerNav} aria-label="Мәзір">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} viewTransition className={linkClass} onClick={() => setMenuOpen(false)}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className={styles.drawerTheme}>
          <CitizenAccount onNavigate={() => setMenuOpen(false)} />
          <ThemeSwitch />
          <InstallApp />
        </div>
      </aside>
    </>
  )
}
