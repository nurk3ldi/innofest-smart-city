import { Alert02Icon, Cancel01Icon, FullScreenIcon, PlayIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo, useState } from 'react'
import type { Map as LeafletMap } from 'leaflet'
import { AttributionControl, CircleMarker, MapContainer, TileLayer, useMap } from 'react-leaflet'
import { api } from '../api/client'
import type { Issue, IssueDetail } from '../api/types'
import CityBrief from '../components/CityBrief'
import IssueTable from '../components/IssueTable'
import { CATEGORY_ICON, CATEGORY_TINT } from '../components/issueVisuals'
import MediaViewer, { type MediaItem } from '../components/MediaViewer'
import NearbyIssues from '../components/NearbyIssues'
import MapControls, { type MapFilters } from '../components/MapControls'
import TopBar from '../components/TopBar'
import { useDarkRoot } from '../hooks/useDarkRoot'
import { useReporterId } from '../hooks/useReporterId'
import { CITY_CENTER } from '../hooks/useGeolocation'
import styles from './HomePage.module.css'

const SEVERITY_COLOR = {
  high: '#FF5C5C',
  medium: '#FF9F43',
  low: '#F5D547',
} as const

const RESOLVED_COLOR = '#3DD68C'

const WARRANTY_COLOR = '#FF8A3D'

function shortDate(value: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  return `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}.${date.getFullYear()}`
}

const colorOf = (issue: Issue) => (issue.status === 'resolved' ? RESOLVED_COLOR : SEVERITY_COLOR[issue.severity])

const STATUS_COLOR: Record<string, string> = {
  new: '#FFFFFF',
  assigned: '#FF9F43',
  in_progress: '#F5D547',
  resolved: '#3DD68C',
  rejected: '#9a9698',
}

const MONTHS = [
  'қаңтар',
  'ақпан',
  'наурыз',
  'сәуір',
  'мамыр',
  'маусым',
  'шілде',
  'тамыз',
  'қыркүйек',
  'қазан',
  'қараша',
  'желтоқсан',
]

function formatTime(value: string): string {
  const date = new Date(value)
  const minutes = Math.round((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return 'Жаңа ғана'
  if (minutes < 60) return `${minutes} минут бұрын`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} сағат бұрын`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days} күн бұрын`
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`
}

function ConfirmButton({
  issue,
  reporterId,
  initiallyConfirmed,
  onDone,
}: {
  issue: Issue
  reporterId: string
  initiallyConfirmed: boolean
  onDone: () => void
}) {
  const [confirmed, setConfirmed] = useState(initiallyConfirmed)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)

  if (issue.status === 'resolved' || issue.status === 'rejected') return null

  const toggle = async () => {
    setBusy(true)
    setFailed(null)
    try {
      if (confirmed) await api.unconfirm(issue.id, reporterId)
      else await api.confirm(issue.id, reporterId)
      setConfirmed(!confirmed)
      onDone()
    } catch (caught) {
      setFailed(caught instanceof Error ? caught.message : 'Қате орын алды')
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      className={`${styles.seen} ${confirmed ? styles.seenDone : ''}`}
      type="button"
      disabled={busy}
      aria-pressed={confirmed}
      title={failed ?? (confirmed ? 'Қайта басып болдырмау' : undefined)}
      onClick={toggle}
    >
      {failed ? 'Болмады' : confirmed ? 'Расталды' : 'Мен де көрдім'}
    </button>
  )
}

function FlyToSelected({ issue }: { issue: Issue | null }) {
  const map = useMap()
  useEffect(() => {
    if (!issue) return
    const zoom = Math.max(map.getZoom(), 15)
    const width = map.getSize().x
    const shift = window.innerWidth > 899 ? width * 0.2 : 0
    const target = map.unproject(map.project([issue.lat, issue.lng], zoom).subtract([shift, 0]), zoom)
    map.flyTo(target, zoom, { duration: 0.8 })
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
  const [filters, setFilters] = useState<MapFilters>({
    mine: true,
    high: true,
    medium: true,
    low: true,
    resolved: false,
    warranty: true,
  })
  const [map, setMap] = useState<LeafletMap | null>(null)
  const [me, setMe] = useState<[number, number] | null>(null)
  const [locating, setLocating] = useState(false)
  const [geoError, setGeoError] = useState(false)

  useDarkRoot()
  const [detail, setDetail] = useState<IssueDetail | null>(null)
  const [viewerIndex, setViewerIndex] = useState<number | null>(null)

  useEffect(() => {
    if (!selected) return
    let active = true
    api
      .getIssue(selected.id)
      .then((data) => active && setDetail(data))
      .catch(() => active && setDetail(null))
    return () => {
      active = false
    }
  }, [selected])

  const media = useMemo<MediaItem[]>(() => {
    if (!selected) return []
    const items: MediaItem[] = []
    const resolved = Boolean(selected.after_photo_url)
    const before = detail?.id === selected.id ? detail.media : selected.photo_url ? [{ url: selected.photo_url, kind: 'photo' as const }] : []
    before.forEach((item) => items.push({ ...item, label: resolved ? 'Бұрын' : undefined }))
    if (selected.after_photo_url) items.push({ url: selected.after_photo_url, kind: 'photo', label: 'Кейін' })
    return items
  }, [selected, detail])

  useEffect(() => {
    if (!geoError) return
    const timer = window.setTimeout(() => setGeoError(false), 2600)
    return () => window.clearTimeout(timer)
  }, [geoError])

  const locate = () => {
    if (!('geolocation' in navigator)) return setGeoError(true)
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point: [number, number] = [position.coords.latitude, position.coords.longitude]
        setMe(point)
        setLocating(false)
        setSelected(null)
        map?.flyTo(point, 16, { duration: 0.9 })
      },
      () => {
        setLocating(false)
        setGeoError(true)
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    )
  }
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

  const visibleIssues = useMemo(() => {
    const mineIds = new Set(myRequests.map((issue) => issue.id))
    return issues.filter((issue) => {
      if (issue.warranty_case && !filters.warranty) return false
      if (mineIds.has(issue.id)) return filters.mine && (issue.status !== 'resolved' || filters.resolved)
      if (issue.status === 'resolved') return filters.resolved
      return filters[issue.severity]
    })
  }, [issues, myRequests, filters])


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
              ref={setMap}
            >
              <FitToContainer />
            <FlyToSelected issue={selected} />
              <AttributionControl position="bottomleft" prefix={false} />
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
                    radius={isSelected ? 10 : issue.warranty_case ? 8 : 7}
                    pathOptions={{
                      color: isSelected ? '#FFFFFF' : issue.warranty_case ? WARRANTY_COLOR : colorOf(issue),
                      weight: isSelected ? 3 : issue.warranty_case ? 5 : 6,
                      opacity: isSelected || issue.warranty_case ? 1 : 0.28,
                      fillColor: issue.warranty_case && !isSelected ? '#FFFFFF' : colorOf(issue),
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
              {me && (
                <CircleMarker
                  center={me}
                  radius={8}
                  pathOptions={{ color: '#FF6B1A', weight: 8, opacity: 0.3, fillColor: '#FFFFFF', fillOpacity: 1 }}
                  interactive={false}
                />
              )}
            </MapContainer>
            <MapControls
              map={map}
              filters={filters}
              onToggle={(key) => {
                setFilters((current) => ({ ...current, [key]: !current[key] }))
                setSelected(null)
              }}
              onLocate={locate}
              locating={locating}
            />
            {viewerIndex !== null && media.length > 0 && (
              <MediaViewer items={media} startIndex={viewerIndex} onClose={() => setViewerIndex(null)} />
            )}
            {geoError && <div className={`${styles.status} ${styles.error}`}>Орныңызды анықтау мүмкін болмады</div>}

            {loading && <div className={styles.status}>Жүктелуде…</div>}
            {error && <div className={`${styles.status} ${styles.error}`}>{error}</div>}

            {selected && (
              <article className={styles.issue}>
                <button className={styles.close} type="button" aria-label="Жабу" onClick={() => setSelected(null)}>
                  <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={2} />
                </button>
                {media.length > 0 ? (
                  <button
                    className={`${styles.photo} ${styles.photoButton}`}
                    type="button"
                    aria-label="Толық экранда ашу"
                    onClick={() => setViewerIndex(0)}
                  >
                    {media[0].kind === 'video' ? (
                      <video className={styles.photoMedia} src={media[0].url} muted playsInline preload="metadata" />
                    ) : (
                      <img className={styles.photoMedia} src={media[0].url} alt="" />
                    )}
                    {media.some((item) => item.kind === 'video') && (
                      <span className={styles.play}>
                        <HugeiconsIcon icon={PlayIcon} size={18} strokeWidth={2} />
                      </span>
                    )}
                    {media.length > 1 && <span className={styles.count}>1/{media.length}</span>}
                    <span className={styles.expand}>
                      <HugeiconsIcon icon={FullScreenIcon} size={18} strokeWidth={1.8} />
                    </span>
                  </button>
                ) : (
                  <div
                    className={`${styles.photo} ${styles.photoEmpty}`}
                    style={{ '--tint': CATEGORY_TINT[selected.category] ?? '#6a6668' } as React.CSSProperties}
                  >
                    <HugeiconsIcon icon={CATEGORY_ICON[selected.category] ?? Alert02Icon} size={44} strokeWidth={1.5} />
                  </div>
                )}
                <span className={`${styles.chip} ${styles.chipOnPhoto}`}>
                  <i style={{ background: STATUS_COLOR[selected.status] ?? '#fff' }} />
                  {selected.status_label}
                </span>
                <div className={styles.issueBody}>
                  {selected.warranty_case && (
                    <span className={styles.warranty}>
                      Кепілдік жағдайы
                      {detail?.id === selected.id && detail.warranty
                        ? ` · ${shortDate(detail.warranty.fixed_at)} жөнделген, ${detail.warranty.contractor ?? 'мердігер көрсетілмеген'}`
                        : ''}
                    </span>
                  )}
                  <h2>{selected.title}</h2>
                  <p>{selected.summary}</p>
                  <div className={styles.footer}>
                    <time className={styles.time} dateTime={selected.created_at}>
                      {formatTime(selected.created_at)}
                    </time>
                    <ConfirmButton
                      key={selected.id}
                      issue={selected}
                      reporterId={reporterId}
                      initiallyConfirmed={mine.some((issue) => issue.id === selected.id)}
                      onDone={() => setVersion((value) => value + 1)}
                    />
                  </div>
                </div>
              </article>
            )}
          </div>
        </section>

        <aside className={styles.side}>
          <section className={styles.card}>
            <CityBrief version={version} />
          </section>
          <section className={styles.card}>
            <NearbyIssues
              issues={issues}
              origin={me ?? [CITY_CENTER.lat, CITY_CENTER.lng]}
              located={Boolean(me)}
              onSelect={setSelected}
            />
          </section>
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
