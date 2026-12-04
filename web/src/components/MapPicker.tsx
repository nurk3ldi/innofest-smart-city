import { Location01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { MapContainer, TileLayer, useMapEvents } from 'react-leaflet'
import styles from './MapPicker.module.css'

export interface Point {
  lat: number
  lng: number
}

interface MapPickerProps {
  start: Point
  onPick: (point: Point) => void
  onClose: () => void
}

function TrackCenter({ onMove }: { onMove: (point: Point) => void }) {
  const map = useMapEvents({
    move: () => {
      const center = map.getCenter()
      onMove({ lat: center.lat, lng: center.lng })
    },
  })
  return null
}

export default function MapPicker({ start, onPick, onClose }: MapPickerProps) {
  const [center, setCenter] = useState<Point>(start)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [onClose])

  return createPortal(
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.sheet} role="dialog" aria-modal="true" aria-label="Картадан орын таңдау" onClick={(event) => event.stopPropagation()}>
        <h2 className={styles.title}>Орынды таңдаңыз</h2>
        <div className={styles.map}>
          <MapContainer
            style={{ position: 'absolute', inset: 0 }}
            center={[start.lat, start.lng]}
            zoom={16}
            zoomControl={false}
            attributionControl={false}
          >
            <TileLayer className={styles.tiles} url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
            <TrackCenter onMove={setCenter} />
          </MapContainer>
          <span className={styles.pin} aria-hidden="true">
            <HugeiconsIcon icon={Location01Icon} size={40} strokeWidth={2} />
          </span>
          <span className={styles.attribution}>© OpenStreetMap</span>
        </div>
        <div className={styles.actions}>
          <button className={styles.secondary} type="button" onClick={onClose}>
            Бас тарту
          </button>
          <button className={styles.primary} type="button" onClick={() => onPick(center)}>
            Осы жер
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
