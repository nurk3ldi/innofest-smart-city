import { ArrowLeft01Icon, ViewIcon, ViewOffSlashIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { api } from '../api/client'
import Logo from '../components/Logo'
import { useDarkRoot } from '../hooks/useDarkRoot'
import styles from './LoginPage.module.css'
import own from './AccountPage.module.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ResetPage() {
  useDarkRoot()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const back = params.get('from') === 'account' ? '/account' : '/login'
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email')
  const [email, setEmail] = useState(params.get('email') ?? '')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const emailError = !email.trim()
    ? 'Email енгізіңіз'
    : !EMAIL_PATTERN.test(email.trim())
      ? 'Email дұрыс емес, мысалы: name@mail.kz'
      : ''
  const codeError = !/^\d{6}$/.test(code) ? 'Хаттағы 6 таңбалы кодты енгізіңіз' : ''
  const passwordError = password.length < 8 ? 'Жаңа құпиясөз кемінде 8 таңба' : ''

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды')
    } finally {
      setBusy(false)
    }
  }

  const sendCode = (event?: FormEvent) => {
    event?.preventDefault()
    setTouched(true)
    if (emailError) return
    run(async () => {
      const result = await api.passwordForgot(email.trim())
      setInfo(result.detail)
      setTouched(false)
      setStep('code')
    })
  }

  const reset = (event: FormEvent) => {
    event.preventDefault()
    setTouched(true)
    if (codeError || passwordError) return
    run(async () => {
      await api.passwordReset(email.trim(), code, password)
      setStep('done')
    })
  }

  return (
    <div className={styles.page}>
      <button
        type="button"
        className={styles.back}
        onClick={() => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate(back))}
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} size={20} strokeWidth={2} />
        Артқа
      </button>
      <main className={styles.card}>
        <Link to={back} className={styles.brand} aria-label="Snappo">
          <Logo className={styles.logo} />
          Snappo
        </Link>

        {step === 'done' ? (
          <>
            <p className={own.note}>Құпиясөз өзгертілді. Енді жаңа құпиясөзбен кіріңіз.</p>
            <Link to={back} className={`${styles.primary} ${own.linkButton}`}>
              Кіру
            </Link>
          </>
        ) : step === 'email' ? (
          <form className={styles.form} onSubmit={sendCode} noValidate>
            <p className={own.note}>Аккаунтыңыздың email-ін енгізіңіз — оған құпиясөзді қалпына келтіру коды келеді.</p>
            <div className={styles.field}>
              <input
                className={`${styles.input} ${touched && emailError ? styles.invalid : ''}`}
                type="email"
                inputMode="email"
                autoComplete="username"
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
            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}
            <button className={styles.primary} type="submit" disabled={busy}>
              Код жіберу
            </button>
          </form>
        ) : (
          <form className={styles.form} onSubmit={reset} noValidate>
            <p className={own.note}>
              {info} <strong>{email.trim()}</strong>
            </p>
            <div className={styles.field}>
              <input
                className={`${styles.input} ${own.code} ${touched && codeError ? styles.invalid : ''}`}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                aria-label="Код"
                maxLength={6}
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                  setError('')
                }}
              />
              {touched && codeError && <span className={styles.hint}>{codeError}</span>}
            </div>
            <div className={styles.field}>
              <div className={styles.passwordWrap}>
                <input
                  className={`${styles.input} ${styles.passwordInput} ${touched && passwordError ? styles.invalid : ''}`}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Жаңа құпиясөз, кемінде 8 таңба"
                  aria-label="Жаңа құпиясөз"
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
              Құпиясөзді өзгерту
            </button>
            <button className={own.textButton} type="button" disabled={busy} onClick={() => sendCode()}>
              Кодты қайта жіберу
            </button>
          </form>
        )}
      </main>
    </div>
  )
}
