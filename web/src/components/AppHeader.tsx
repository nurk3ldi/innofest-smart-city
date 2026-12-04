import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router'
import styles from './AppHeader.module.css'

const NAV_ITEMS = [
  { to: '/home', label: 'Басты бет' },
  { to: '/report', label: 'Шағым жіберу' },
]

interface AvatarProps {
  src?: string | null
}

function Avatar({ src }: AvatarProps) {
  if (src) return <img className={styles.avatarImage} src={src} alt="" />
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 19.5c1.4-3 4-4.5 7-4.5s5.6 1.5 7 4.5" />
    </svg>
  )
}

export default function AppHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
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

  const linkClass = ({ isActive }: { isActive: boolean }) => `${styles.navLink} ${isActive ? styles.active : ''}`

  return (
    <>
      <header className={styles.header}>
        <Link to="/" className={styles.brand} aria-label="Snappo, басты бет">
          Snappo
        </Link>

        <nav className={styles.nav} aria-label="Негізгі мәзір">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <button className={`${styles.iconButton} ${styles.avatar}`} type="button" aria-label="Профиль">
          <Avatar />
        </button>

        <button
          className={`${styles.iconButton} ${styles.menuButton}`}
          type="button"
          aria-label="Мәзір"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
      </header>

      <div
        className={`${styles.overlay} ${menuOpen ? styles.overlayOpen : ''}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />
      <aside className={`${styles.drawer} ${menuOpen ? styles.drawerOpen : ''}`} aria-hidden={!menuOpen} inert={!menuOpen}>
        <div className={styles.drawerTop}>
          <button className={`${styles.iconButton} ${styles.drawerAvatar}`} type="button" aria-label="Профиль">
            <Avatar />
          </button>
          <button className={styles.iconButton} type="button" aria-label="Жабу" onClick={() => setMenuOpen(false)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <nav className={styles.drawerNav} aria-label="Мәзір">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClass} onClick={() => setMenuOpen(false)}>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  )
}
