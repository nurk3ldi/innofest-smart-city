import { Link } from 'react-router'
import styles from './TitleBar.module.css'

interface TitleBarProps {
  title: string
  backTo?: string
}

export default function TitleBar({ title, backTo }: TitleBarProps) {
  return (
    <header className={styles.bar}>
      <div className={styles.inner}>
        {backTo && (
          <Link to={backTo} className={styles.back} aria-label="Артқа">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </Link>
        )}
        <h1 className={styles.title}>{title}</h1>
      </div>
    </header>
  )
}
