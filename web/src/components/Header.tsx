import { Link } from 'react-router'
import styles from './Header.module.css'

interface HeaderProps {
  back?: boolean
}

export default function Header({ back = false }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.start}>
        {back && (
          <Link to="/" className={styles.back} aria-label="Артқа">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </Link>
        )}
        <Link to="/" className={styles.brand}>
          Ақылды қала
        </Link>
      </div>
      {!back && (
        <Link to="/report" className={styles.action}>
          Шағым жіберу
        </Link>
      )}
    </header>
  )
}
