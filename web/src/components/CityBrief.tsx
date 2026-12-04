import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { CityBrief as CityBriefData } from '../api/types'
import Robot from './Robot'
import styles from './CityBrief.module.css'

function formatDuration(hours: number | null): string | null {
  if (hours === null) return null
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

  const duration = data ? formatDuration(data.avg_resolution_hours) : null

  return (
    <div className={styles.wrap}>
      <div className={styles.info}>
        <div className={styles.head}>
          <h2 className={styles.title}>Қала бүгін</h2>
          <span className={styles.badge}>ЖИ шолуы</span>
        </div>
        {data ? (
          <>
            {data.available && <p className={styles.text}>{data.text}</p>}
            <div className={styles.figure}>
              <span className={styles.big}>{data.open}</span>
              <span className={styles.unit}>ашық</span>
            </div>
            <p className={styles.meta}>
              Шешілді {data.resolved}
              {duration && ` · орташа ${duration}`}
            </p>
          </>
        ) : (
          <p className={styles.text}>{failed ? 'Деректі жүктеу мүмкін болмады' : 'Жүктелуде…'}</p>
        )}
      </div>
      <div className={styles.stage}>
        <Robot className={styles.robot} />
      </div>
    </div>
  )
}
