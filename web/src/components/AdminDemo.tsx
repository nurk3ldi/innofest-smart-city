import { useState } from 'react'
import { api } from '../api/client'
import styles from './Admin.module.css'

export default function AdminDemo() {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState('')

  const reset = async () => {
    setBusy(true)
    setError('')
    setResult('')
    try {
      const { issues } = await api.resetDemo()
      setResult(`Дайын: ${issues} демо шағым қайта жасалды`)
      setConfirming(false)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қалпына келтіру мүмкін болмады')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={`${styles.card} ${styles.resetCard}`}>
      <h2 className={styles.cardTitle}>Демо деректерді қалпына келтіру</h2>
      <p className={styles.note}>Таныстырылым алдында жүйені бастапқы күйге қайтарады. Бірнеше секунд алады.</p>
      <ul className={styles.steps}>
        <li>Барлық шағым, фото, тарих, хабарлама, ескерту және жөндеу есептері өшіріледі.</li>
        <li>Демо мекемелердің атауы, деректемелері және санаттар бағыты бастапқы күйге келеді.</li>
        <li>Демо шағымдар қайта жасалады.</li>
        <li>Қызметкерлер, қосылған мекемелер және жүйе журналы сақталады.</li>
      </ul>
      {error && <p className={styles.error}>{error}</p>}
      {result && <p className={styles.success}>{result}</p>}
      <div className={styles.actions}>
        {confirming ? (
          <>
            <button type="button" className={styles.danger} disabled={busy} onClick={reset}>
              {busy ? 'Қалпына келтірілуде…' : 'Иә, қалпына келтіру'}
            </button>
            <button type="button" className={styles.ghost} disabled={busy} onClick={() => setConfirming(false)}>
              Бас тарту
            </button>
          </>
        ) : (
          <button
            type="button"
            className={styles.primary}
            onClick={() => {
              setConfirming(true)
              setResult('')
            }}
          >
            Қалпына келтіру
          </button>
        )}
      </div>
    </section>
  )
}
