import {
  FilterHorizontalIcon,
  FullScreenIcon,
  Gps01Icon,
  MinimizeScreenIcon,
  MinusSignIcon,
  PlusSignIcon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import type { Map as LeafletMap } from 'leaflet'
import { useEffect, useRef, useState } from 'react'
import styles from './MapControls.module.css'

export interface MapFilters {
  mine: boolean
  high: boolean
  medium: boolean
  low: boolean
  resolved: boolean
}

const OPTIONS: { key: keyof MapFilters; label: string; color: string }[] = [
  { key: 'mine', label: 'Менің шағымдарым', color: '#FFFFFF' },
  { key: 'high', label: 'Жоғары қауіп', color: '#FF5C5C' },
  { key: 'medium', label: 'Орташа қауіп', color: '#FF9F43' },
  { key: 'low', label: 'Төмен қауіп', color: '#F5D547' },
  { key: 'resolved', label: 'Шешілген', color: '#3DD68C' },
]

interface MapControlsProps {
  map: LeafletMap | null
  filters: MapFilters
  onToggle: (key: keyof MapFilters) => void
  onLocate: () => void
  locating: boolean
  fullscreen: boolean
  onFullscreen: () => void
}

export default function MapControls({ map, filters, onToggle, onLocate, locating, fullscreen, onFullscreen }: MapControlsProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <>
      <div className={styles.top} ref={ref}>
        <button
          className={`${styles.button} ${open ? styles.active : ''}`}
          type="button"
          aria-label="Сүзгі"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <HugeiconsIcon icon={FilterHorizontalIcon} size={20} strokeWidth={1.8} />
        </button>
        {open && (
          <div className={styles.menu}>
            {OPTIONS.map((option) => (
              <label key={option.key} className={styles.option}>
                <input type="checkbox" checked={filters[option.key]} onChange={() => onToggle(option.key)} />
                <span className={styles.box} aria-hidden="true" />
                <i className={styles.dot} style={{ background: option.color }} />
                {option.label}
              </label>
            ))}
          </div>
        )}
      </div>

      <div className={styles.zoom}>
        <button className={styles.button} type="button" aria-label="Жақындату" onClick={() => map?.zoomIn()}>
          <HugeiconsIcon icon={PlusSignIcon} size={20} strokeWidth={2} />
        </button>
        <span className={styles.divider} />
        <button className={styles.button} type="button" aria-label="Алыстату" onClick={() => map?.zoomOut()}>
          <HugeiconsIcon icon={MinusSignIcon} size={20} strokeWidth={2} />
        </button>
      </div>

      <div className={styles.bottom}>
        <button
          className={styles.button}
          type="button"
          aria-label={fullscreen ? 'Толық экраннан шығу' : 'Толық экран'}
          onClick={onFullscreen}
        >
          <HugeiconsIcon icon={fullscreen ? MinimizeScreenIcon : FullScreenIcon} size={20} strokeWidth={1.8} />
        </button>
        <button
          className={`${styles.button} ${locating ? styles.pulse : ''}`}
          type="button"
          aria-label="Менің орным"
          onClick={onLocate}
        >
          <HugeiconsIcon icon={Gps01Icon} size={20} strokeWidth={1.8} />
        </button>
      </div>
    </>
  )
}
