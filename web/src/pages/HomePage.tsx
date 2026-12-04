import { Cancel01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo, useState } from 'react'
import { AttributionControl, CircleMarker, MapContainer, TileLayer, useMap } from 'react-leaflet'
import { api } from '../api/client'
import type { Issue } from '../api/types'
import IssueTable from '../components/IssueTable'
import QuickActions from '../components/QuickActions'
import TopBar from '../components/TopBar'
import { useReporterId } from '../hooks/useReporterId'
import { CITY_CENTER } from '../hooks/useGeolocation'
import styles from './HomePage.module.css'

const SEVERITY_COLOR = {
  high: '#FF5C5C',
  medium: '#FF9F43',
  low: '#F5D547',
} as const

const RESOLVED_COLOR = '#3DD68C'

const colorOf = (issue: Issue) => (issue.status === 'resolved' ? RESOLVED_COLOR : SEVERITY_COLOR[issue.severity])

function FlyToSelected({ issue }: { issue: Issue | null }) {
  const map = useMap()
  useEffect(() => {
    if (issue) map.flyTo([issue.lat, issue.lng], Math.max(map.getZoom(), 15), { duration: 0.8 })
  }, [issue, map])
  return null
}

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
  const [showResolved, setShowResolved] = useState(false)
  const [version, setVersion] = useState(0)
  const reporterId = useReporterId()
  const [mine, setMine] = useState<Issue[]>([])

  useEffect(() => {
    let active = true
    api
      .myIssues(reporterId)
      .then((items) => active && setMine(items))
      .catch(() => active && setMine([]))
    return () => {
      active = false
    }
  }, [reporterId, version])

  const myRequests = useMemo(() => {
    if (mine.length > 0) return mine
    const statuses = ['new', 'assigned', 'in_progress', 'resolved', 'rejected']
    const picked = statuses
      .map((status) => issues.find((issue) => issue.status === status && issue.photo_url) ?? issues.find((issue) => issue.status === status))
      .filter((issue): issue is Issue => Boolean(issue))
    return [...picked, ...issues.filter((issue) => issue.photo_url && !picked.includes(issue))].slice(0, 6)
  }, [mine, issues])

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
  }, [version])

  const visibleIssues = useMemo(
    () => (showResolved ? issues : issues.filter((issue) => issue.status !== 'resolved')),
    [issues, showResolved],
  )


  return (
    <div className={styles.page}>
      <TopBar />
      <main className={styles.layout}>
        <section className={styles.mapCard}>
          <div className={styles.mapFrame}>
            <MapContainer
              className={styles.map}
              style={{ position: 'absolute', inset: 0, height: '100%', width: '100%' }}
              center={[CITY_CENTER.lat, CITY_CENTER.lng]}
              zoom={13}
              zoomControl={false}
              attributionControl={false}
            >
              <FitToContainer />
            <FlyToSelected issue={selected} />
              <AttributionControl position="topright" prefix={false} />
              <TileLayer
                className={styles.tiles}
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OSM</a>'
                maxZoom={19}
              />
              {visibleIssues.map((issue) => {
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
        </section>

        <aside className={styles.side}>
          <section className={`${styles.card} ${styles.padded}`}>
            <QuickActions
              showResolved={showResolved}
              onToggleResolved={() => {
                setShowResolved((value) => !value)
                setSelected(null)
              }}
            />
          </section>
          <section className={styles.card} />
        </aside>

        <section className={`${styles.card} ${styles.wide}`}>
          <IssueTable
            issues={myRequests}
            onChanged={() => setVersion((value) => value + 1)}
            onSelect={(issue) => {
              setSelected(issue)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          />
        </section>
      </main>
    </div>
  )
}
