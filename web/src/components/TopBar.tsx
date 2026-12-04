import { Cancel01Icon, Mail02Icon, Menu01Icon, UserIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router'
import Logo from './Logo'
import styles from './TopBar.module.css'

const NAV_ITEMS = [
  { to: '/home', label: 'Басты бет' },
  { to: '/report', label: 'Шағым жіберу' },
  { to: '/my', label: 'Менің шағымдарым' },
]

export default function TopBar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(() => window.scrollY > 0)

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
        <Link to="/home" className={styles.brand}>
          <Logo className={styles.logo} />
          Snappo
        </Link>

        <nav className={styles.nav} aria-label="Негізгі мәзір">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className={styles.actions}>
          <button className={`${styles.round} ${styles.plain}`} type="button" aria-label="Хабарламалар">
            <HugeiconsIcon icon={Mail02Icon} size={18} strokeWidth={1.8} />
          </button>
          <button className={`${styles.round} ${styles.avatar}`} type="button" aria-label="Профиль">
            <HugeiconsIcon icon={UserIcon} size={20} strokeWidth={1.8} />
          </button>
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
            <NavLink key={item.to} to={item.to} className={linkClass} onClick={() => setMenuOpen(false)}>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  )
}
