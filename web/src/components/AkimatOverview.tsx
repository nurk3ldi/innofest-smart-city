import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { AkimatOverview as Overview, ContractorStat } from '../api/types'
import { ContractorRating, duration } from './OverviewView'
import base from './OverviewView.module.css'
import styles from './AkimatOverview.module.css'

export type AkimatTarget = 'overdue' | 'disputed' | 'remarks' | 'all' | 'resolved'

function Count({ value, tone }: { value: number; tone?: 'bad' | 'warn' }) {
  const className = value === 0 ? styles.zero : tone === 'bad' ? styles.bad : tone === 'warn' ? styles.warnText : undefined
  return <span className={`${className ?? ''} num`}>{value}</span>
}

export default function AkimatOverview({
  onOpen,
  onOpenOrganization,
}: {
  onOpen: (target: AkimatTarget) => void
  onOpenOrganization: (slug: string) => void
}) {
  const [data, setData] = useState<Overview | null>(null)
  const [contractors, setContractors] = useState<ContractorStat[] | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setError(false)
    Promise.all([api.akimatOverview(), api.contractors()])
      .then(([overview, rating]) => {
        if (!active) return
        setData(overview)
        setContractors(rating)
      })
      .catch(() => active && setError(true))
    return () => {
      active = false
    }
  }, [attempt])

  if (error) {
    return (
      <section className={`${base.card} ${base.state}`}>
        <p>Деректерді жүктеу мүмкін болмады</p>
        <button className={base.retry} type="button" onClick={() => setAttempt((value) => value + 1)}>
          Қайталау
        </button>
      </section>
    )
  }

  if (!data || !contractors) {
    return (
      <div className={base.grid} aria-busy="true">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className={`${base.tile} ${base.skeleton}`} />
        ))}
        <div className={`${base.card} ${base.wide} ${base.skeleton} ${base.tall}`} />
      </div>
    )
  }

  const { totals, moderation } = data
  const maxCategory = Math.max(1, ...data.by_category.map((item) => item.count))

  const tiles: { label: string; value: string; target?: AkimatTarget; accent?: boolean }[] = [
    { label: 'Барлық шағым', value: String(totals.total), target: 'all' },
    { label: 'Ашық шағым', value: String(totals.open) },
    { label: 'Шешілді', value: String(totals.resolved), target: 'resolved' },
    { label: 'Мерзімі өткен', value: String(totals.overdue), target: 'overdue', accent: true },
    { label: 'Орташа шешу уақыты', value: duration(totals.avg_resolution_hours) },
    { label: 'Тұрғын дауласқан', value: String(totals.disputed), target: 'disputed' },
    { label: 'Кепілдік жағдайы', value: String(totals.warranty_cases) },
    { label: 'Жауапсыз ескерту', value: String(totals.open_remarks), target: 'remarks' },
  ]

  const facts = [
    { label: 'Қарауды күтуде', value: String(moderation.waiting) },
    { label: '24 сағаттан асқан', value: String(moderation.waiting_overdue) },
    { label: 'ЖИ күмәнданған', value: String(moderation.flagged) },
    { label: 'Мекемеге жіберді', value: String(moderation.assigned_total) },
    { label: 'Қабылдамады', value: String(moderation.rejected) },
    { label: 'Орташа жіберу уақыты', value: duration(moderation.avg_assign_hours) },
  ]

  return (
    <div className={base.grid}>
      {tiles.map((tile) =>
        tile.target ? (
          <button
            key={tile.label}
            type="button"
            className={`${base.tile} ${styles.tileButton} ${tile.accent ? `${base.accent} ${styles.warn}` : ''}`}
            onClick={() => onOpen(tile.target!)}
          >
            <span className={`${base.value} num`}>{tile.value}</span>
            <span className={base.label}>{tile.label}</span>
          </button>
        ) : (
          <div key={tile.label} className={`${base.tile} ${tile.accent ? base.accent : ''}`}>
            <span className={`${base.value} num`}>{tile.value}</span>
            <span className={base.label}>{tile.label}</span>
          </div>
        ),
      )}

      <section className={`${base.card} ${base.wide}`}>
        <header className={base.cardHead}>
          <h2 className={base.cardTitle}>Мекемелер жұмысы</h2>
          <p className={base.cardNote}>
            Мерзімі өткен — 7 күннен асқан ашық тапсырма. Ең көп мәселесі бар мекеме жоғарыда. Шағымдарын көру үшін жолды басыңыз.
          </p>
        </header>
        <div className={base.table} role="table" aria-label="Мекемелер жұмысы">
          <div className={`${styles.orgRow} ${styles.orgHead}`} role="row">
            <span role="columnheader">Мекеме</span>
            <span role="columnheader">Жаңа</span>
            <span role="columnheader">Жұмыста</span>
            <span role="columnheader">Шешілді</span>
            <span role="columnheader">Мерзімі өткен</span>
            <span role="columnheader">Дауласқан</span>
            <span role="columnheader">Ескерту</span>
            <span role="columnheader">Орташа уақыт</span>
          </div>
          {data.organizations.map((item) => (
            <button
              key={item.slug}
              type="button"
              className={styles.orgRow}
              role="row"
              onClick={() => onOpenOrganization(item.slug)}
            >
              <span className={styles.orgName} role="cell">
                <i style={{ background: item.color }} />
                <span>{item.name}</span>
              </span>
              <span role="cell" data-label="Жаңа">
                <Count value={item.assigned} />
              </span>
              <span role="cell" data-label="Жұмыста">
                <Count value={item.in_progress} />
              </span>
              <span role="cell" data-label="Шешілді">
                <Count value={item.resolved} />
              </span>
              <span role="cell" data-label="Мерзімі өткен">
                <Count value={item.overdue} tone="bad" />
              </span>
              <span role="cell" data-label="Дауласқан">
                <Count value={item.disputed} tone="bad" />
              </span>
              <span role="cell" data-label="Ескерту">
                <Count value={item.open_remarks} tone="warn" />
              </span>
              <span role="cell" data-label="Орташа уақыт">
                {duration(item.avg_resolution_hours)}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className={`${base.card} ${base.wide}`}>
        <header className={base.cardHead}>
          <h2 className={base.cardTitle}>Бақылаушы жұмысы</h2>
          <p className={base.cardNote}>
            Жаңа шағымдарды қарау жылдамдығы. Жауапсыз ескерту: {moderation.open_remarks}.
          </p>
        </header>
        <dl className={styles.facts}>
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd className="num">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <ContractorRating contractors={contractors} />

      {data.by_category.length > 0 && (
        <section className={`${base.card} ${base.wide}`}>
          <header className={base.cardHead}>
            <h2 className={base.cardTitle}>Санаттар бойынша</h2>
          </header>
          <ul className={base.bars}>
            {data.by_category.map((item) => (
              <li key={item.code}>
                <span className={base.barName}>{item.name}</span>
                <span className={base.track}>
                  <i style={{ width: `${(item.count / maxCategory) * 100}%` }} />
                </span>
                <b className={base.barValue}>{item.count}</b>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
