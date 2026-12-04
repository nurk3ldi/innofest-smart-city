import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { CityBrief as CityBriefData } from '../api/types'
import Robot from './Robot'
import styles from './CityBrief.module.css'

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
      <div className={styles.info}>
        <div className={styles.head}>
          <h2 className={styles.title}>Қала бүгін</h2>
          <span className={styles.badge}>ЖИ шолуы</span>
        </div>
        {data ? (
          <p className={styles.text}>{data.available ? data.text : 'ЖИ шолуы қазір дайындалуда'}</p>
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
