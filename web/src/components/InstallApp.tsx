import { Download04Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useInstall } from '../hooks/useInstall'
import styles from './ThemeSwitch.module.css'

export default function InstallApp() {
  const { installed, canPrompt, ios, install } = useInstall()

  if (installed || (!canPrompt && !ios)) return null

  return (
    <div className={styles.root}>
      <span className={styles.label}>Қолданба</span>
      {canPrompt ? (
        <button type="button" className={styles.install} onClick={install}>
          <HugeiconsIcon icon={Download04Icon} size={18} strokeWidth={1.8} />
          Телефонға орнату
        </button>
      ) : (
        <p className={styles.hint}>Safari-де «Бөлісу» батырмасын басып, «Басты экранға қосу» таңдаңыз.</p>
      )}
    </div>
  )
}
