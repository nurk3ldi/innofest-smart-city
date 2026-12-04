import { Camera01Icon, Logout01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useRef, useState } from 'react'
import { api } from '../api/client'
import type { Me } from '../api/types'
import { compressImage } from '../lib/image'
import styles from './ProfileView.module.css'
import ThemeSwitch from './ThemeSwitch'

const ROLE_LABEL: Record<Me['role'], string> = {
  moderator: 'Бақылаушы',
  organization: 'Мекеме қызметкері',
  akimat: 'Әкімдік',
  admin: 'Әкімші',
}

export default function ProfileView({
  me,
  onLogout,
  onUpdated,
}: {
  me: Me
  onLogout: () => void
  onUpdated: (me: Me) => void
}) {
  const name = me.full_name || me.email
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const run = async (action: () => Promise<Me>) => {
    setBusy(true)
    setError('')
    try {
      onUpdated(await action())
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={styles.card}>
      <div className={styles.head}>
        <input
          ref={input}
          className={styles.hidden}
          type="file"
          accept="image/*"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) run(async () => api.uploadAvatar(await compressImage(file)))
          }}
        />
        <button
          type="button"
          className={styles.avatar}
          aria-label="Аватарды өзгерту"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          {me.avatar_url ? <img src={me.avatar_url} alt="" /> : name.trim().charAt(0).toUpperCase()}
          <span className={styles.camera} aria-hidden="true">
            <HugeiconsIcon icon={Camera01Icon} size={16} strokeWidth={2} />
          </span>
        </button>
        <div className={styles.identity}>
          <h2 className={styles.name}>{name}</h2>
          <div className={styles.chips}>
            <span className={styles.chip}>{ROLE_LABEL[me.role]}</span>
            {me.is_demo && <span className={`${styles.chip} ${styles.demo}`}>Демо аккаунт</span>}
          </div>
          <div className={styles.avatarActions}>
            <button type="button" className={styles.link} disabled={busy} onClick={() => input.current?.click()}>
              {busy ? 'Жүктелуде…' : me.avatar_url ? 'Фотоны ауыстыру' : 'Фото жүктеу'}
            </button>
            {me.avatar_url && !busy && (
              <button type="button" className={styles.link} onClick={() => run(api.removeAvatar)}>
                Өшіру
              </button>
            )}
          </div>
          {error && <p className={styles.error}>{error}</p>}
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

      <ThemeSwitch />

      <button className={styles.logout} type="button" onClick={onLogout}>
        <HugeiconsIcon icon={Logout01Icon} size={18} strokeWidth={1.8} />
        Шығу
      </button>
    </section>
  )
}
