import { Logout03Icon, UserIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { api, ApiError } from '../api/client'
import { signOutCitizen, useCitizenAccount } from '../hooks/useReporterId'
import styles from './CitizenAccount.module.css'

let checked = false

export default function CitizenAccount({ onNavigate }: { onNavigate?: () => void }) {
  const account = useCitizenAccount()

  useEffect(() => {
    if (!account || checked) return
    checked = true
    api
      .citizenMe()
      .then((me) => me.role !== 'citizen' && signOutCitizen())
      .catch((error) => error instanceof ApiError && error.status === 401 && signOutCitizen())
  }, [account])

  const signOut = async () => {
    try {
      await api.logout()
    } catch {
      return
    }
    signOutCitizen()
    onNavigate?.()
  }

  if (!account) {
    return (
      <div className={styles.root}>
        <span className={styles.label}>Аккаунт</span>
        <p className={styles.hint}>Тіркелсеңіз, шағымдарыңыз аккаунтқа сақталады және кез келген құрылғыдан көрінеді.</p>
        <div className={styles.row}>
          <Link to="/account" className={styles.primary} onClick={onNavigate}>
            Кіру
          </Link>
          <Link to="/account?mode=register" className={styles.secondary} onClick={onNavigate}>
            Тіркелу
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.root}>
      <span className={styles.label}>Аккаунт</span>
      <div className={styles.user}>
        <span className={styles.avatar} aria-hidden="true">
          <HugeiconsIcon icon={UserIcon} size={18} strokeWidth={1.8} />
        </span>
        <span className={styles.who}>
          <strong>{account.full_name}</strong>
          <small>{account.email}</small>
        </span>
        <button type="button" className={styles.out} aria-label="Шығу" title="Шығу" onClick={signOut}>
          <HugeiconsIcon icon={Logout03Icon} size={18} strokeWidth={1.8} />
        </button>
      </div>
    </div>
  )
}
