import { Cancel01Icon, Download04Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { RepairReport } from '../api/types'
import ReportDocument from './ReportDocument'
import styles from './ReportPreview.module.css'

const PAPER = 794

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

function useHeight<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [height, setHeight] = useState(0)
  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new ResizeObserver(() => setHeight(node.offsetHeight))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return [ref, height] as const
}

function printReport(report: RepairReport) {
  const title = document.title
  document.title = `Жөндеу есебі ${report.number}`
  const restore = () => {
    document.title = title
    window.removeEventListener('afterprint', restore)
  }
  window.addEventListener('afterprint', restore)
  window.print()
}

export function ReportViewer({ report, onClose }: { report: RepairReport; onClose: () => void }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [paper, paperHeight] = useHeight<HTMLDivElement>()
  const scale = width ? Math.min(1, width / PAPER) : 1

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [onClose])

  return createPortal(
    <div className={`${styles.overlay} report-print-root`} role="dialog" aria-label={`Есеп ${report.number}`}>
      <div className={styles.toolbar}>
        <span className={styles.toolbarTitle}>№ {report.number}</span>
        <button type="button" className={styles.download} onClick={() => printReport(report)}>
          <HugeiconsIcon icon={Download04Icon} size={18} strokeWidth={1.8} />
          PDF жүктеу
        </button>
        <button type="button" className={styles.close} aria-label="Жабу" onClick={onClose}>
          <HugeiconsIcon icon={Cancel01Icon} size={20} strokeWidth={1.8} />
        </button>
      </div>
      <div className={styles.scroll} onClick={(event) => event.target === event.currentTarget && onClose()}>
        <div ref={ref} className={styles.fit}>
          <div className={styles.sheet} style={{ height: (paperHeight || 1123) * scale, width: PAPER * scale }}>
            <div ref={paper} className={styles.scaled} style={{ transform: `scale(${scale})` }}>
              <ReportDocument report={report} />
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default function ReportPreview({ report, label = 'Толық көру' }: { report: RepairReport; label?: string }) {
  const [ref, width] = useWidth<HTMLButtonElement>()
  const [open, setOpen] = useState(false)
  const scale = width ? width / PAPER : 0.4

  return (
    <>
      <button ref={ref} type="button" className={styles.thumb} onClick={() => setOpen(true)} aria-label={`Есепті ашу: ${report.number}`}>
        <div className={styles.scaled} style={{ transform: `scale(${scale})` }}>
          <ReportDocument report={report} />
        </div>
        <span className={styles.fade} />
        <span className={styles.open}>{label}</span>
      </button>
      {open && <ReportViewer report={report} onClose={() => setOpen(false)} />}
    </>
  )
}
