import { ArrowLeft01Icon, ViewIcon, ViewOffSlashIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../api/client'
import type { DemoAccount, Me } from '../api/types'
import Logo from '../components/Logo'
import { useDarkRoot } from '../hooks/useDarkRoot'
import { staffHome } from '../hooks/useStaff'
import styles from './LoginPage.module.css'
import own from './AccountPage.module.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function homeOf(me: Me): string {
  return staffHome(me.role)
}

export default function LoginPage() {
  useDarkRoot()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [touched, setTouched] = useState({ email: false, password: false })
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

  const emailError = !email.trim()
    ? 'Email енгізіңіз'
    : !EMAIL_PATTERN.test(email.trim())
      ? 'Email дұрыс емес, мысалы: name@mail.kz'
      : ''
  const passwordError = !password ? 'Құпиясөзді енгізіңіз' : password.length < 6 ? 'Құпиясөз кемінде 6 таңба' : ''
  const showEmailError = touched.email && emailError
  const showPasswordError = touched.password && passwordError

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    setTouched({ email: true, password: true })
    if (emailError || passwordError) return
    enter(() => api.login(email.trim(), password))
  }

  const moderator = demo.find((account) => account.role === 'moderator')
  const organization = demo.find((account) => account.role === 'organization')
  const akimat = demo.find((account) => account.role === 'akimat')
  const admin = demo.find((account) => account.role === 'admin')

  return (
    <div className={styles.page}>
      <button
        type="button"
        className={styles.back}
        onClick={() => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate('/'))}
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} size={20} strokeWidth={2} />
        Артқа
      </button>
      <main className={styles.card}>
        <Link to="/" className={styles.brand} aria-label="Snappo, басты бет">
          <Logo className={styles.logo} />
          Snappo
        </Link>

        <form className={styles.form} onSubmit={onSubmit} noValidate>
          <div className={styles.field}>
            <input
              className={`${styles.input} ${showEmailError ? styles.invalid : ''}`}
              type="email"
              inputMode="email"
              autoComplete="username"
              placeholder="Email"
              aria-label="Email"
              aria-invalid={Boolean(showEmailError)}
              aria-describedby={showEmailError ? 'email-error' : undefined}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                setError('')
              }}
              onBlur={() => email && setTouched((current) => ({ ...current, email: true }))}
            />
            {showEmailError && (
              <span className={styles.hint} id="email-error">
                {emailError}
              </span>
            )}
          </div>
          <div className={styles.field}>
            <div className={styles.passwordWrap}>
              <input
                className={`${styles.input} ${styles.passwordInput} ${showPasswordError ? styles.invalid : ''}`}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Құпиясөз"
                aria-label="Құпиясөз"
                aria-invalid={Boolean(showPasswordError)}
                aria-describedby={showPasswordError ? 'password-error' : undefined}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setError('')
                }}
                onBlur={() => password && setTouched((current) => ({ ...current, password: true }))}
              />
              <button
                className={styles.eye}
                type="button"
                aria-label={showPassword ? 'Құпиясөзді жасыру' : 'Құпиясөзді көрсету'}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((value) => !value)}
              >
                <HugeiconsIcon icon={showPassword ? ViewOffSlashIcon : ViewIcon} size={20} strokeWidth={1.8} />
              </button>
            </div>
            {showPasswordError && (
              <span className={styles.hint} id="password-error">
                {passwordError}
              </span>
            )}
          </div>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          <button className={styles.primary} type="submit" disabled={busy}>
            Кіру
          </button>
          <Link to={`/reset?email=${encodeURIComponent(email.trim())}`} className={own.forgot}>
            Құпиясөзді ұмыттыңыз ба?
          </Link>
        </form>

        {(moderator || organization || akimat || admin) && (
          <>
            <p className={styles.or}>Демо ретінде</p>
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
              {akimat && (
                <button className={styles.secondary} type="button" disabled={busy} onClick={() => enter(() => api.demoLogin('akimat'))}>
                  Әкімдік
                </button>
              )}
            </div>
            {admin && (
              <button
                className={`${styles.secondary} ${styles.full}`}
                type="button"
                disabled={busy}
                onClick={() => enter(() => api.demoLogin('admin'))}
              >
                Әкімші
              </button>
            )}
          </>
        )}
      </main>
    </div>
  )
}
