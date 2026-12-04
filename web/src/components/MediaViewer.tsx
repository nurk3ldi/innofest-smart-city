import { ArrowLeft01Icon, ArrowRight01Icon, Cancel01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import styles from './MediaViewer.module.css'

export interface MediaItem {
  url: string
  kind: 'photo' | 'video'
  label?: string
}

interface MediaViewerProps {
  items: MediaItem[]
  startIndex: number
  onClose: () => void
}

export default function MediaViewer({ items, startIndex, onClose }: MediaViewerProps) {
  const [index, setIndex] = useState(startIndex)
  const item = items[index]
  const many = items.length > 1

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowRight') setIndex((value) => (value + 1) % items.length)
      if (event.key === 'ArrowLeft') setIndex((value) => (value - 1 + items.length) % items.length)
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [items.length, onClose])

  if (!item) return null

  return createPortal(
    <div className={styles.backdrop} role="dialog" aria-modal="true" onClick={onClose}>
      <button className={`${styles.round} ${styles.close}`} type="button" aria-label="Жабу" onClick={onClose}>
        <HugeiconsIcon icon={Cancel01Icon} size={20} strokeWidth={2} />
      </button>

      <figure className={styles.stage} onClick={(event) => event.stopPropagation()}>
        {item.kind === 'video' ? (
          <video key={item.url} className={styles.media} src={item.url} controls autoPlay playsInline />
        ) : (
          <img key={item.url} className={styles.media} src={item.url} alt="" />
        )}
        {item.label && <figcaption className={styles.label}>{item.label}</figcaption>}
      </figure>

      {many && (
        <>
          <button
            className={`${styles.round} ${styles.prev}`}
            type="button"
            aria-label="Алдыңғы"
            onClick={(event) => {
              event.stopPropagation()
              setIndex((value) => (value - 1 + items.length) % items.length)
            }}
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={22} strokeWidth={2} />
          </button>
          <button
            className={`${styles.round} ${styles.next}`}
            type="button"
            aria-label="Келесі"
            onClick={(event) => {
              event.stopPropagation()
              setIndex((value) => (value + 1) % items.length)
            }}
          >
            <HugeiconsIcon icon={ArrowRight01Icon} size={22} strokeWidth={2} />
          </button>
          <div className={styles.dots}>
            {items.map((media, position) => (
              <i key={media.url} className={position === index ? styles.dotActive : undefined} />
            ))}
          </div>
        </>
      )}
    </div>,
    document.body,
  )
}
