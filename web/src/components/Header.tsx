import { Link } from 'react-router'
import styles from './Header.module.css'

export default function Header() {
  return (
    <header className={styles.header}>
      <Link to="/" className={styles.brand}>
        Ақылды қала
      </Link>
      <Link to="/home" className={styles.action}>
        Жалғастыру
      </Link>
    </header>
  )
}
