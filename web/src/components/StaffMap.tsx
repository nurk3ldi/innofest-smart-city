import 'leaflet/dist/leaflet.css'
import { Cancel01Icon, MinusSignIcon, PlusSignIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import type { Map as LeafletMap } from 'leaflet'
import { useEffect, useMemo, useState } from 'react'
import { AttributionControl, CircleMarker, MapContainer, TileLayer, useMap } from 'react-leaflet'
import type { Issue, Status } from '../api/types'
import { CITY_CENTER } from '../hooks/useGeolocation'
import { SEVERITY_COLOR, STATUS_COLOR } from './issueVisuals'
import styles from './StaffMap.module.css'

const STATUS_LABEL: Record<Status, string> = {
  new: 'Жаңа',
  assigned: 'Мекемеде',
  in_progress: 'Жұмыста',
  resolved: 'Шешілді',
  rejected: 'Қабылданбады',
}

const WARRANTY_COLOR = '#FF8A3D'

const pad = (value: number) => String(value).padStart(2, '0')

function formatDate(value: string): string {
  const date = new Date(value)
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`
}

function FitToContainer() {
  const map = useMap()
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map])
  return null
}

export default function StaffMap({
  load,
  statuses,
  initial,
  onOpen,
  showOrganization = true,
}: {
  load: () => Promise<Issue[]>
  statuses: Status[]
  initial: Status[]
  onOpen: (issue: Issue) => void
  showOrganization?: boolean
}) {
  const [issues, setIssues] = useState<Issue[] | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [visible, setVisible] = useState<Set<Status>>(() => new Set(initial))
  const [selected, setSelected] = useState<Issue | null>(null)
  const [map, setMap] = useState<LeafletMap | null>(null)

  useEffect(() => {
    let active = true
    setError(false)
    load()
      .then((items) => active && setIssues(items.filter((item) => statuses.includes(item.status))))
      .catch(() => active && setError(true))
    return () => {
      active = false
    }
  }, [attempt])

  const counts = useMemo(() => {
    const result = Object.fromEntries(statuses.map((status) => [status, 0])) as Record<Status, number>
    for (const issue of issues ?? []) result[issue.status] += 1
    return result
  }, [issues, statuses])

  const shown = useMemo(() => (issues ?? []).filter((issue) => visible.has(issue.status)), [issues, visible])

  const toggle = (status: Status) => {
    setVisible((current) => {
      const next = new Set(current)
      if (next.has(status)) next.delete(status)
      else next.add(status)
      return next
    })
    if (selected?.status === status) setSelected(null)
  }

  return (
    <section className={styles.card}>
      <MapContainer
        className={styles.map}
        center={[CITY_CENTER.lat, CITY_CENTER.lng]}
        zoom={13}
        zoomControl={false}
        attributionControl={false}
        ref={setMap}
      >
        <FitToContainer />
        <AttributionControl position="bottomleft" prefix={false} />
        <TileLayer
          className={styles.tiles}
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OSM</a>'
          maxZoom={19}
        />
        {shown.map((issue) => {
          const active = selected?.id === issue.id
          const color = STATUS_COLOR[issue.status]
          return (
            <CircleMarker
              key={issue.id}
              center={[issue.lat, issue.lng]}
              radius={active ? 10 : issue.warranty_case ? 8 : 7}
              pathOptions={{
                color: active ? '#FFFFFF' : issue.warranty_case ? WARRANTY_COLOR : color,
                weight: active ? 3 : issue.warranty_case ? 5 : 6,
                opacity: active || issue.warranty_case ? 1 : 0.3,
                fillColor: color,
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

      <div className={styles.filters} role="group" aria-label="Күй бойынша сүзгі">
        {statuses.map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={visible.has(status)}
            className={`${styles.chip} ${visible.has(status) ? styles.chipOn : ''}`}
            onClick={() => toggle(status)}
          >
            <i style={{ background: STATUS_COLOR[status] }} />
            {STATUS_LABEL[status]}
            <span className="num">{counts[status]}</span>
          </button>
        ))}
      </div>

      <div className={styles.zoom}>
        <button type="button" aria-label="Жақындату" onClick={() => map?.zoomIn()}>
          <HugeiconsIcon icon={PlusSignIcon} size={20} strokeWidth={2} />
        </button>
        <button type="button" aria-label="Алыстату" onClick={() => map?.zoomOut()}>
          <HugeiconsIcon icon={MinusSignIcon} size={20} strokeWidth={2} />
        </button>
      </div>

      {issues === null && !error && <div className={styles.status}>Жүктелуде…</div>}
      {error && (
        <div className={styles.status}>
          Картаны жүктеу мүмкін болмады
          <button type="button" onClick={() => setAttempt((value) => value + 1)}>
            Қайталау
          </button>
        </div>
      )}
      {issues !== null && shown.length === 0 && !error && <div className={styles.status}>Таңдалған күйде шағым жоқ</div>}

      {selected && (
        <article className={styles.sheet} aria-live="polite">
          <button type="button" className={styles.close} aria-label="Жабу" onClick={() => setSelected(null)}>
            <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={2} />
          </button>
          {selected.photo_url ? (
            <div className={styles.photo} style={{ backgroundImage: `url(${selected.photo_url})` }} />
          ) : null}
          <div className={styles.body}>
            <div className={styles.tags}>
              <span className={styles.tag}>
                <i style={{ background: STATUS_COLOR[selected.status] }} />
                {selected.status_label}
              </span>
              <span className={styles.tag}>
                <i style={{ background: SEVERITY_COLOR[selected.severity] }} />
                {selected.severity_label}
              </span>
              {selected.warranty_case && <span className={`${styles.tag} ${styles.warranty}`}>Кепілдік</span>}
            </div>
            <h3 className={styles.title}>{selected.title || 'Шағым'}</h3>
            <p className={styles.meta}>
              № {selected.id} · {formatDate(selected.created_at)} · {selected.category_label}
              {showOrganization && selected.organization ? ` · ${selected.organization.name}` : ''}
            </p>
            <button type="button" className={styles.open} onClick={() => onOpen(selected)}>
              Шағымды ашу
            </button>
          </div>
        </article>
      )}
    </section>
  )
}
