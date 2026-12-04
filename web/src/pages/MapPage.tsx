import 'leaflet/dist/leaflet.css'
import { useEffect, useState } from 'react'
import { CircleMarker, MapContainer, TileLayer } from 'react-leaflet'
import { Link } from 'react-router'
import { api } from '../api/client'
import type { Issue } from '../api/types'
import TitleBar from '../components/TitleBar'
import { CITY_CENTER } from '../hooks/useGeolocation'
import styles from './MapPage.module.css'

const SEVERITY_COLOR = {
  high: '#E5484D',
  medium: '#F2811D',
  low: '#E2A800',
} as const

const RESOLVED_COLOR = '#2EA66B'

const SEVERITY_CLASS = {
  high: styles.high,
  medium: styles.medium,
  low: styles.low,
} as const

function markerColor(issue: Issue): string {
  return issue.status === 'resolved' ? RESOLVED_COLOR : SEVERITY_COLOR[issue.severity]
}

export default function MapPage() {
  const [issues, setIssues] = useState<Issue[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Issue | null>(null)

  useEffect(() => {
    let active = true
    api
      .listIssues()
      .then((data) => active && setIssues(data))
      .catch((caught: Error) => active && setError(caught.message))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  return (
    <div className={styles.screen}>
      <TitleBar title="Карта" backTo="/" />
      <main className={styles.mapArea}>
        <MapContainer
          className={styles.map}
          center={[CITY_CENTER.lat, CITY_CENTER.lng]}
          zoom={13}
          zoomControl={false}
          attributionControl
        >
          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            maxZoom={19}
          />
          {issues.map((issue) => {
            const color = markerColor(issue)
            const isSelected = selected?.id === issue.id
            return (
              <CircleMarker
                key={issue.id}
                center={[issue.lat, issue.lng]}
                radius={isSelected ? 11 : 8}
                pathOptions={{ color: '#FFFFFF', weight: 2, fillColor: color, fillOpacity: 1 }}
                eventHandlers={{
                  click: (event) => {
                    event.originalEvent.stopPropagation()
                    setSelected(issue)
                  },
                }}
              />
            )
          })}
        </MapContainer>

        {loading && <div className={styles.status}>Жүктелуде…</div>}
        {error && <div className={`${styles.status} ${styles.error}`}>{error}</div>}

        {selected && (
          <section className={styles.sheet} aria-live="polite">
            <button className={styles.close} type="button" aria-label="Жабу" onClick={() => setSelected(null)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
            {selected.photo_url && <img className={styles.photo} src={selected.photo_url} alt="" />}
            <h2 className={styles.sheetTitle}>{selected.title}</h2>
            <dl className={styles.facts}>
              <div>
                <dt>Қауіптілігі</dt>
                <dd>
                  <i className={`${styles.dot} ${SEVERITY_CLASS[selected.severity]}`} />
                  {selected.severity_label}
                </dd>
              </div>
              <div>
                <dt>Күйі</dt>
                <dd>{selected.status_label}</dd>
              </div>
              <div>
                <dt>Мекеме</dt>
                <dd>{selected.organization?.name ?? '—'}</dd>
              </div>
            </dl>
          </section>
        )}

        {!selected && (
          <Link to="/report" className={styles.report}>
            Шағым жіберу
          </Link>
        )}
      </main>
    </div>
  )
}
