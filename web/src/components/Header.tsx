import { Link } from 'react-router'
import styles from './Header.module.css'

export default function Header() {
  return (
    <header className={styles.header}>
      <Link to="/" className={styles.brand}>
        Snappo
      </Link>
      <div className={styles.actions}>
        <Link to="/login" className={styles.staff} aria-label="Қызметкерлерге кіру">
          <span className={styles.long}>Қызметкерлерге кіру</span>
          <span className={styles.short}>Кіру</span>
        </Link>
        <Link to="/home" className={styles.action}>
          Жалғастыру
        </Link>
      </div>
    </header>
  )
}
