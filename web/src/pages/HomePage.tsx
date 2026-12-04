import { Alert02Icon, Cancel01Icon, CheckmarkCircle02Icon, Location01Icon, UserMultipleIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo, useState } from 'react'
import { AttributionControl, CircleMarker, MapContainer, TileLayer, useMap } from 'react-leaflet'
import { api } from '../api/client'
import type { Issue } from '../api/types'
import TopBar from '../components/TopBar'
import { CITY_CENTER } from '../hooks/useGeolocation'
import styles from './HomePage.module.css'

const SEVERITY_COLOR = {
  high: '#FF5C5C',
  medium: '#FF9F43',
  low: '#F5D547',
} as const

const RESOLVED_COLOR = '#3DD68C'

const colorOf = (issue: Issue) => (issue.status === 'resolved' ? RESOLVED_COLOR : SEVERITY_COLOR[issue.severity])

function FitToContainer() {
  const map = useMap()
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(map.getContainer())
    const timer = window.setTimeout(() => map.invalidateSize(), 300)
    return () => {
      observer.disconnect()
      window.clearTimeout(timer)
    }
  }, [map])
  return null
}

export default function HomePage() {
  const [issues, setIssues] = useState<Issue[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Issue | null>(null)

  useEffect(() => {
    let active = true
    api
      .listIssues(true)
      .then((data) => active && setIssues(data))
      .catch((caught: Error) => active && setError(caught.message))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const openIssues = useMemo(() => issues.filter((issue) => issue.status !== 'resolved'), [issues])

  const stats = useMemo(() => {
    const total = issues.length || 1
    const high = openIssues.filter((issue) => issue.severity === 'high').length
    const resolved = issues.length - openIssues.length
    const votes = issues.reduce((sum, issue) => sum + issue.reports_count + issue.confirmations_count, 0)
    return [
      { value: openIssues.length, label: 'Ашық', icon: Location01Icon, tone: styles.toneOrange, share: openIssues.length / total },
      { value: high, label: 'Жоғары қауіп', icon: Alert02Icon, tone: styles.toneRed, share: high / total },
      { value: resolved, label: 'Шешілді', icon: CheckmarkCircle02Icon, tone: styles.toneGreen, share: resolved / total },
      { value: votes, label: 'Растау', icon: UserMultipleIcon, tone: styles.toneBlue, share: 1 },
    ]
  }, [issues, openIssues])

  return (
    <div className={styles.page}>
      <TopBar />
      <main className={styles.layout}>
        <section className={styles.mapCard}>
          <div className={styles.mapFrame}>
            <MapContainer
              className={styles.map}
              center={[CITY_CENTER.lat, CITY_CENTER.lng]}
              zoom={13}
              zoomControl={false}
              attributionControl={false}
            >
              <FitToContainer />
              <AttributionControl position="topright" prefix={false} />
              <TileLayer
                className={styles.tiles}
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OSM</a>'
                maxZoom={19}
              />
              {openIssues.map((issue) => {
                const isSelected = selected?.id === issue.id
                return (
                  <CircleMarker
                    key={issue.id}
                    center={[issue.lat, issue.lng]}
                    radius={isSelected ? 10 : 7}
                    pathOptions={{
                      color: isSelected ? '#FFFFFF' : colorOf(issue),
                      weight: isSelected ? 3 : 6,
                      opacity: isSelected ? 1 : 0.28,
                      fillColor: colorOf(issue),
                      fillOpacity: 1,
                    }}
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
              <article className={styles.issue}>
                <button className={styles.close} type="button" aria-label="Жабу" onClick={() => setSelected(null)}>
                  <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={2} />
                </button>
                {selected.photo_url && <img className={styles.photo} src={selected.photo_url} alt="" />}
                <div className={styles.issueBody}>
                  <span className={styles.chip}>
                    <i style={{ background: colorOf(selected) }} />
                    {selected.severity_label}
                  </span>
                  <h2>{selected.title}</h2>
                  <p>{selected.organization?.name ?? selected.status_label}</p>
                </div>
              </article>
            )}
          </div>

          <div className={styles.stats}>
            {stats.map((stat) => (
              <div key={stat.label} className={styles.stat}>
                <b>{loading ? '—' : stat.value}</b>
                <span className={styles.statLabel}>
                  <i className={`${styles.statIcon} ${stat.tone}`}>
                    <HugeiconsIcon icon={stat.icon} size={12} strokeWidth={2.2} />
                  </i>
                  {stat.label}
                </span>
                <span className={styles.track}>
                  <span className={stat.tone} style={{ width: `${Math.max(12, Math.round(stat.share * 100))}%` }} />
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
