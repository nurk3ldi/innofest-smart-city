import { Logout01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import type { Me } from '../api/types'
import styles from './ProfileView.module.css'

const ROLE_LABEL: Record<Me['role'], string> = {
  moderator: 'Бақылаушы',
  organization: 'Мекеме қызметкері',
  admin: 'Әкімші',
}

export default function ProfileView({ me, onLogout }: { me: Me; onLogout: () => void }) {
  const name = me.full_name || me.email
  return (
    <section className={styles.card}>
      <div className={styles.head}>
        <span className={styles.avatar} aria-hidden="true">
          {name.trim().charAt(0).toUpperCase()}
        </span>
        <div className={styles.identity}>
          <h2 className={styles.name}>{name}</h2>
          <div className={styles.chips}>
            <span className={styles.chip}>{ROLE_LABEL[me.role]}</span>
            {me.is_demo && <span className={`${styles.chip} ${styles.demo}`}>Демо аккаунт</span>}
          </div>
        </div>
      </div>

      <dl className={styles.facts}>
        <div>
          <dt>Email</dt>
          <dd>{me.email}</dd>
        </div>
        <div>
          <dt>Рөлі</dt>
          <dd>{ROLE_LABEL[me.role]}</dd>
        </div>
        {me.organization && (
          <div className={styles.wide}>
            <dt>Мекеме</dt>
            <dd>
              <i className={styles.dot} style={{ background: me.organization.color }} />
              {me.organization.name}
            </dd>
          </div>
        )}
      </dl>

      <button className={styles.logout} type="button" onClick={onLogout}>
        <HugeiconsIcon icon={Logout01Icon} size={18} strokeWidth={1.8} />
        Шығу
      </button>
    </section>
  )
}
