import { useId } from 'react'
import { useTheme, type Theme } from '../hooks/useTheme'
import styles from './ThemeSwitch.module.css'

const THEMES: { value: Theme; label: string }[] = [
  { value: 'warm', label: 'Жылы сұр' },
  { value: 'black', label: 'Қараңғы' },
]

export default function ThemeSwitch() {
  const [theme, setTheme] = useTheme()
  const id = useId()

  return (
    <div className={styles.root}>
      <span className={styles.label} id={id}>
        Тема
      </span>
      <div className={styles.segmented} role="radiogroup" aria-labelledby={id}>
        {THEMES.map((item) => (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={theme === item.value}
            className={`${styles.option} ${theme === item.value ? styles.optionActive : ''}`}
            onClick={() => setTheme(item.value)}
          >
            <i className={`${styles.swatch} ${styles[item.value]}`} aria-hidden="true" />
            {item.label}
          </button>
        ))}
      </div>
    </div>
  )
}
