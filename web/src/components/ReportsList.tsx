import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { RepairReport } from '../api/types'
import { formatDay, money } from './ReportDocument'
import styles from './ReportFlow.module.css'
import ReportPreview from './ReportPreview'

export default function ReportsList({ slug, onOpen }: { slug: string; onOpen: (issueId: number) => void }) {
  const [reports, setReports] = useState<RepairReport[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    api.organizationReports(slug).then(setReports).catch(() => setFailed(true))
  }, [slug])

  if (failed) return <p className={styles.lead}>Есептерді жүктеу мүмкін болмады</p>
  if (!reports) return <div className={styles.loading} aria-busy="true" />
  if (!reports.length) return <p className={styles.lead}>Әзірге есеп жоқ. Ол шағым шешілгенде жасалады.</p>

  return (
    <div className={styles.reportGrid}>
      {reports.map((report) => (
        <article key={report.id} className={styles.card}>
          <ReportPreview report={report} />
          <button type="button" className={styles.reportLink} onClick={() => onOpen(report.issue_id)}>
            <span className={styles.cardHead}>
              <b>№ {report.number}</b>
              <span className={`${styles.status} ${report.status === 'signed' ? styles.statusSigned : styles.statusDraft}`}>
                {report.status === 'signed' ? 'Расталды' : 'Жоба'}
              </span>
            </span>
            <span className={styles.reportTitle}>{report.issue_title}</span>
            <span className={styles.reportMeta}>
              {formatDay(report.resolved_at)} · {report.contractor_name || '—'}
              {report.total > 0 ? ` · ${money(report.total)} ₸` : ''}
            </span>
          </button>
        </article>
      ))}
    </div>
  )
}
