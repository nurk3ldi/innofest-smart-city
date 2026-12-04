import { ArrowRight01Icon, Camera01Icon, CheckmarkCircle02Icon, LeftToRightListBulletIcon, Mail02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api/client'
import { useReporterId } from '../hooks/useReporterId'
import styles from './QuickActions.module.css'

interface QuickActionsProps {
  showResolved: boolean
  onToggleResolved: () => void
}

export default function QuickActions({ showResolved, onToggleResolved }: QuickActionsProps) {
  const reporterId = useReporterId()
  const [myCount, setMyCount] = useState<number | null>(null)
  const [unread, setUnread] = useState<number | null>(null)

  useEffect(() => {
    let active = true
    api
      .myIssues(reporterId)
      .then((items) => active && setMyCount(items.length))
      .catch(() => active && setMyCount(null))
    api
      .notifications(reporterId)
      .then((items) => active && setUnread(items.filter((item) => !item.is_read).length))
      .catch(() => active && setUnread(null))
    return () => {
      active = false
    }
  }, [reporterId])

  return (
    <div className={styles.grid}>
      <Link to="/report" className={styles.primary}>
        <span className={styles.primaryIcon}>
          <HugeiconsIcon icon={Camera01Icon} size={22} strokeWidth={1.8} />
        </span>
        <span className={styles.primaryText}>Шағым жіберу</span>
        <HugeiconsIcon icon={ArrowRight01Icon} size={22} strokeWidth={2} />
      </Link>

      <button className={styles.tile} type="button">
        <span className={styles.tileTop}>
          <span className={styles.icon}>
            <HugeiconsIcon icon={LeftToRightListBulletIcon} size={20} strokeWidth={1.8} />
          </span>
          {myCount !== null && <span className={styles.count}>{myCount}</span>}
        </span>
        <span className={styles.label}>Шағымдарым</span>
      </button>

      <button className={styles.tile} type="button">
        <span className={styles.tileTop}>
          <span className={styles.icon}>
            <HugeiconsIcon icon={Mail02Icon} size={20} strokeWidth={1.8} />
          </span>
          {unread ? <span className={`${styles.count} ${styles.countAccent}`}>{unread}</span> : null}
        </span>
        <span className={styles.label}>Хабарламалар</span>
      </button>

      <button className={styles.tile} type="button" aria-pressed={showResolved} onClick={onToggleResolved}>
        <span className={styles.tileTop}>
          <span className={styles.icon}>
            <HugeiconsIcon icon={CheckmarkCircle02Icon} size={20} strokeWidth={1.8} />
          </span>
          <span className={styles.switch} aria-hidden="true" />
        </span>
        <span className={styles.label}>Шешілгендер</span>
      </button>
    </div>
  )
}
