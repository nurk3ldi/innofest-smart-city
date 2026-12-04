import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { CityStats, ContractorStat } from '../api/types'
import styles from './OverviewView.module.css'

export function duration(hours: number | null): string {
  if (hours === null) return '—'
  if (hours < 24) return `${Math.round(hours)} сағ`
  return `${(hours / 24).toFixed(1).replace('.0', '')} күн`
}

function rateColor(rate: number): string {
  if (rate >= 0.5) return '#FF5C5C'
  if (rate > 0) return '#FF9F43'
  return '#C6F135'
}

export function ContractorRating({ contractors }: { contractors: ContractorStat[] }) {
  return (
    <section className={`${styles.card} ${styles.wide}`}>
      <header className={styles.cardHead}>
        <h2 className={styles.cardTitle}>Мердігерлер рейтингі</h2>
        <p className={styles.cardNote}>Кепілдік мерзімінде сол жердің қайта бұзылу үлесі. Ең нашары жоғарыда.</p>
      </header>
      {contractors.length === 0 ? (
        <p className={styles.empty}>Әзірге мердігер тіркелген жөндеу жоқ</p>
      ) : (
        <div className={styles.table} role="table" aria-label="Мердігерлер рейтингі">
          <div className={`${styles.row} ${styles.headRow}`} role="row">
            <span role="columnheader">Мердігер</span>
            <span role="columnheader">Жөндеді</span>
            <span role="columnheader">Қайта бұзылды</span>
            <span role="columnheader">Қайталану</span>
            <span role="columnheader">Белсенді кепілдік</span>
          </div>
          {contractors.map((item) => (
            <div key={item.contractor} className={styles.row} role="row">
              <span className={styles.name} role="cell">
                {item.contractor}
              </span>
              <span role="cell" data-label="Жөндеді">
                {item.fixed}
              </span>
              <span role="cell" data-label="Қайта бұзылды" className={item.returned ? styles.bad : undefined}>
                {item.returned}
              </span>
              <span role="cell" data-label="Қайталану" className={styles.rate}>
                <span className={styles.track}>
                  <i
                    style={{
                      width: `${Math.max(item.return_rate * 100, 2)}%`,
                      background: rateColor(item.return_rate),
                    }}
                  />
                </span>
                <b>{Math.round(item.return_rate * 100)}%</b>
              </span>
              <span role="cell" data-label="Белсенді кепілдік">
                {item.active_warranties}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export default function OverviewView() {
  const [stats, setStats] = useState<CityStats | null>(null)
  const [contractors, setContractors] = useState<ContractorStat[] | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setError(false)
    Promise.all([api.stats(), api.contractors()])
      .then(([city, rating]) => {
        if (!active) return
        setStats(city)
        setContractors(rating)
      })
      .catch(() => active && setError(true))
    return () => {
      active = false
    }
  }, [attempt])

  if (error) {
    return (
      <section className={`${styles.card} ${styles.state}`}>
        <p>Деректерді жүктеу мүмкін болмады</p>
        <button className={styles.retry} type="button" onClick={() => setAttempt((value) => value + 1)}>
          Қайталау
        </button>
      </section>
    )
  }

  if (!stats || !contractors) {
    return (
      <div className={styles.grid} aria-busy="true">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className={`${styles.tile} ${styles.skeleton}`} />
        ))}
        <div className={`${styles.card} ${styles.wide} ${styles.skeleton} ${styles.tall}`} />
      </div>
    )
  }

  const returned = contractors.reduce((sum, item) => sum + item.returned, 0)
  const organizations = stats.by_organization.filter((item) => item.count > 0)
  const maxOrganization = Math.max(1, ...organizations.map((item) => item.count))

  const tiles = [
    { label: 'Ашық шағым', value: String(stats.open) },
    { label: 'Шешілді', value: String(stats.resolved) },
    { label: 'Орташа шешу уақыты', value: duration(stats.avg_resolution_hours) },
    { label: 'Кепілдік бойынша қайта бұзылған', value: String(returned), accent: true },
  ]

  return (
    <div className={styles.grid}>
      {tiles.map((tile) => (
        <div key={tile.label} className={`${styles.tile} ${tile.accent ? styles.accent : ''}`}>
          <span className={styles.value}>{tile.value}</span>
          <span className={styles.label}>{tile.label}</span>
        </div>
      ))}

      <ContractorRating contractors={contractors} />

      {organizations.length > 0 && (
        <section className={`${styles.card} ${styles.wide}`}>
          <header className={styles.cardHead}>
            <h2 className={styles.cardTitle}>Мекемелер бойынша шағымдар</h2>
          </header>
          <ul className={styles.bars}>
            {organizations.map((item) => (
              <li key={item.code}>
                <span className={styles.barName}>{item.name}</span>
                <span className={styles.track}>
                  <i style={{ width: `${(item.count / maxOrganization) * 100}%` }} />
                </span>
                <b className={styles.barValue}>{item.count}</b>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
