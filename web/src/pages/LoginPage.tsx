import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../api/client'
import type { DemoAccount, Me } from '../api/types'
import Logo from '../components/Logo'
import { useDarkRoot } from '../hooks/useDarkRoot'
import styles from './LoginPage.module.css'

export function homeOf(me: Me): string {
  return me.role === 'organization' ? '/organization' : '/moderator'
}

export default function LoginPage() {
  useDarkRoot()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [demo, setDemo] = useState<DemoAccount[]>([])

  useEffect(() => {
    api.demoAccounts().then(setDemo).catch(() => setDemo([]))
  }, [])

  const enter = async (action: () => Promise<Me>) => {
    setBusy(true)
    setError('')
    try {
      const me = await action()
      navigate(homeOf(me), { replace: true })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды')
      setBusy(false)
    }
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!email.trim() || !password) {
      setError('Email мен құпиясөзді енгізіңіз')
      return
    }
    enter(() => api.login(email.trim(), password))
  }

  const moderator = demo.find((account) => account.role === 'moderator')
  const organization = demo.find((account) => account.role === 'organization')

  return (
    <div className={styles.page}>
      <main className={styles.card}>
        <Link to="/" className={styles.brand} aria-label="Snappo, басты бет">
          <Logo className={styles.logo} />
          Snappo
        </Link>
        <p className={styles.sub}>Бақылаушы мен мекеме қызметкерлеріне</p>

        <form className={styles.form} onSubmit={onSubmit} noValidate>
          <input
            className={styles.input}
            type="email"
            autoComplete="username"
            placeholder="Email"
            aria-label="Email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <input
            className={styles.input}
            type="password"
            autoComplete="current-password"
            placeholder="Құпиясөз"
            aria-label="Құпиясөз"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          <button className={styles.primary} type="submit" disabled={busy}>
            Кіру
          </button>
        </form>

        {(moderator || organization) && (
          <>
            <p className={styles.or}>немесе демо ретінде кіру</p>
            <div className={styles.demo}>
              {moderator && (
                <button className={styles.secondary} type="button" disabled={busy} onClick={() => enter(() => api.demoLogin('moderator'))}>
                  Бақылаушы
                </button>
              )}
              {organization?.organization && (
                <button
                  className={styles.secondary}
                  type="button"
                  disabled={busy}
                  onClick={() => enter(() => api.demoLogin('organization', organization.organization!.slug))}
                >
                  Мекеме
                </button>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  )
}
