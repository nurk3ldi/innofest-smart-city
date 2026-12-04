import { Link } from 'react-router'
import styles from './Header.module.css'

export default function Header() {
  return (
    <header className={styles.header}>
      <Link to="/" className={styles.brand}>
        Ақылды қала
      </Link>
      <nav className={styles.nav}>
        <Link to="/map" className={styles.link}>
          Карта
        </Link>
        <Link to="/report" className={styles.action}>
          Шағым жіберу
        </Link>
      </nav>
    </header>
  )
}
