import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { CityBrief as CityBriefData } from '../api/types'
import styles from './CityBrief.module.css'

function formatDuration(hours: number | null): string {
  if (hours === null) return '—'
  if (hours < 48) return `${Math.round(hours)} сағ`
  return `${(hours / 24).toFixed(1).replace('.', ',')} күн`
}

export default function CityBrief({ version }: { version: number }) {
  const [data, setData] = useState<CityBriefData | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    api
      .cityBrief()
      .then((value) => {
        if (!active) return
        setData(value)
        setFailed(false)
      })
      .catch(() => active && setFailed(true))
    return () => {
      active = false
    }
  }, [version])

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <h2 className={styles.title}>Қала бүгін</h2>
        <span className={styles.badge}>ЖИ шолуы</span>
      </div>
      {data ? (
        <>
          {data.available && <p className={styles.text}>{data.text}</p>}
          <dl className={styles.stats}>
            <div>
              <dt>Ашық</dt>
              <dd>{data.open}</dd>
            </div>
            <div>
              <dt>Шешілді</dt>
              <dd>{data.resolved}</dd>
            </div>
            <div>
              <dt>Орташа мерзім</dt>
              <dd>{formatDuration(data.avg_resolution_hours)}</dd>
            </div>
          </dl>
        </>
      ) : (
        <p className={styles.muted}>{failed ? 'Деректі жүктеу мүмкін болмады' : 'Жүктелуде…'}</p>
      )}
    </div>
  )
}
