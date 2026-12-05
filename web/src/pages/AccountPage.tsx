import { ArrowLeft01Icon, ViewIcon, ViewOffSlashIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { api } from '../api/client'
import Logo from '../components/Logo'
import { useDarkRoot } from '../hooks/useDarkRoot'
import { currentReporterId, signInCitizen } from '../hooks/useReporterId'
import styles from './LoginPage.module.css'
import own from './AccountPage.module.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type Mode = 'login' | 'register'

export default function AccountPage() {
  useDarkRoot()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'register' ? 'register' : 'login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const nameError = mode === 'register' && name.trim().length < 2 ? 'Атыңызды жазыңыз' : ''
  const emailError = !email.trim()
    ? 'Email енгізіңіз'
    : !EMAIL_PATTERN.test(email.trim())
      ? 'Email дұрыс емес, мысалы: name@mail.kz'
      : ''
  const passwordError = !password
    ? 'Құпиясөзді енгізіңіз'
    : mode === 'register' && password.length < 8
      ? 'Құпиясөз кемінде 8 таңба'
      : ''

  const switchMode = (next: Mode) => {
    setMode(next)
    setError('')
    setTouched(false)
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setTouched(true)
    if (nameError || emailError || passwordError) return
    setBusy(true)
    setError('')
    try {
      const reporterId = currentReporterId()
      const result =
        mode === 'register'
          ? await api.citizenRegister({ full_name: name.trim(), email: email.trim(), password, reporter_id: reporterId })
          : await api.citizenLogin({ email: email.trim(), password, reporter_id: reporterId })
      signInCitizen(result.user.reporter_id ?? reporterId, { full_name: result.user.full_name, email: result.user.email })
      navigate('/my', { replace: true })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды')
      setBusy(false)
    }
  }

  return (
    <div className={styles.page}>
      <button
        type="button"
        className={styles.back}
        onClick={() => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate('/home'))}
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} size={20} strokeWidth={2} />
        Артқа
      </button>
      <main className={styles.card}>
        <Link to="/home" className={styles.brand} aria-label="Snappo, басты бет">
          <Logo className={styles.logo} />
          Snappo
        </Link>

        <div className={own.tabs} role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`${own.tab} ${mode === 'login' ? own.tabActive : ''}`}
            onClick={() => switchMode('login')}
          >
            Кіру
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`${own.tab} ${mode === 'register' ? own.tabActive : ''}`}
            onClick={() => switchMode('register')}
          >
            Тіркелу
          </button>
        </div>

        <p className={own.note}>
          {mode === 'register'
            ? 'Осы құрылғыдағы шағымдарыңыз аккаунтқа көшеді. Оларды кез келген телефоннан көресіз.'
            : 'Кіргенде осы құрылғыдағы шағымдар да аккаунтыңызға қосылады.'}
        </p>

        <form className={styles.form} onSubmit={onSubmit} noValidate>
          {mode === 'register' && (
            <div className={styles.field}>
              <input
                className={`${styles.input} ${touched && nameError ? styles.invalid : ''}`}
                autoComplete="name"
                placeholder="Аты-жөніңіз"
                aria-label="Аты-жөніңіз"
                value={name}
                onChange={(event) => {
                  setName(event.target.value)
                  setError('')
                }}
              />
              {touched && nameError && <span className={styles.hint}>{nameError}</span>}
            </div>
          )}
          <div className={styles.field}>
            <input
              className={`${styles.input} ${touched && emailError ? styles.invalid : ''}`}
              type="email"
              inputMode="email"
              autoComplete={mode === 'register' ? 'email' : 'username'}
              placeholder="Email"
              aria-label="Email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                setError('')
              }}
            />
            {touched && emailError && <span className={styles.hint}>{emailError}</span>}
          </div>
          <div className={styles.field}>
            <div className={styles.passwordWrap}>
              <input
                className={`${styles.input} ${styles.passwordInput} ${touched && passwordError ? styles.invalid : ''}`}
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                placeholder={mode === 'register' ? 'Құпиясөз, кемінде 8 таңба' : 'Құпиясөз'}
                aria-label="Құпиясөз"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setError('')
                }}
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
            {touched && passwordError && <span className={styles.hint}>{passwordError}</span>}
          </div>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          <button className={styles.primary} type="submit" disabled={busy}>
            {mode === 'register' ? 'Тіркелу' : 'Кіру'}
          </button>
          {mode === 'login' && (
            <Link to={`/reset?from=account&email=${encodeURIComponent(email.trim())}`} className={own.forgot}>
              Құпиясөзді ұмыттыңыз ба?
            </Link>
          )}
        </form>
      </main>
    </div>
  )
}
