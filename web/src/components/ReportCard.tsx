import { Download04Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useState } from 'react'
import { ApiError, api } from '../api/client'
import type { RepairReport } from '../api/types'
import { DateField } from './Fields'
import styles from './ReportFlow.module.css'
import ReportPreview, { ReportViewer } from './ReportPreview'
import WorkItems, { itemsOf, type Line, linesOf } from './WorkItems'

function Editor({
  slug,
  report,
  onSaved,
  onCancel,
}: {
  slug: string
  report: RepairReport
  onSaved: (report: RepairReport) => void
  onCancel: () => void
}) {
  const [lines, setLines] = useState<Line[]>(() => linesOf(report))
  const [contractor, setContractor] = useState(report.contractor_name)
  const [contractorBin, setContractorBin] = useState(report.contractor_bin)
  const [contractNumber, setContractNumber] = useState(report.contract_number)
  const [contractDate, setContractDate] = useState(report.contract_date)
  const [text, setText] = useState(report.ai_text)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const binInvalid = contractorBin !== '' && !/^\d{12}$/.test(contractorBin)
  const save = async () => {
    const items = itemsOf(lines)
    if (!items.length) {
      setError('Кемінде бір жұмыс түрін жазыңыз')
      return
    }
    if (binInvalid) {
      setError('БСН 12 цифрдан тұрады')
      return
    }
    setBusy(true)
    setError('')
    try {
      onSaved(
        await api.updateReport(slug, report.issue_id, {
          items,
          contractor_name: contractor.trim(),
          contractor_bin: contractorBin,
          contract_number: contractNumber.trim(),
          contract_date: contractDate,
          ai_text: text.trim(),
        }),
      )
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Сақтау мүмкін болмады')
      setBusy(false)
    }
  }

  return (
    <section className={styles.card}>
      <h3 className={styles.panelTitle}>Есепті өзгерту</h3>

      <WorkItems lines={lines} vatRate={report.vat_rate} onChange={setLines} />

      <div className={styles.form}>
        <label className={`${styles.field} ${styles.wide}`}>
          <span>Мердігер</span>
          <input value={contractor} maxLength={200} onChange={(event) => setContractor(event.target.value)} />
        </label>
        <label className={styles.field}>
          <span>Мердігер БСН</span>
          <input
            className={binInvalid ? styles.invalid : undefined}
            inputMode="numeric"
            maxLength={12}
            value={contractorBin}
            onChange={(event) => setContractorBin(event.target.value.replace(/\D/g, ''))}
          />
        </label>
        <label className={styles.field}>
          <span>Шарт №</span>
          <input value={contractNumber} maxLength={60} onChange={(event) => setContractNumber(event.target.value)} />
        </label>
        <label className={`${styles.field} ${styles.wide}`}>
          <span>Шарт күні</span>
          <DateField label="Шарт күні" value={contractDate} onChange={setContractDate} />
        </label>
        <label className={`${styles.field} ${styles.wide}`}>
          <span>Жұмыстың сипаттамасы</span>
          <textarea rows={4} maxLength={3000} value={text} onChange={(event) => setText(event.target.value)} />
        </label>
      </div>

      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.actions}>
        <button type="button" className={styles.primary} disabled={busy} onClick={save}>
          {busy ? 'Сақталуда…' : 'Сақтау'}
        </button>
        <button type="button" className={styles.ghost} disabled={busy} onClick={onCancel}>
          Бас тарту
        </button>
      </div>
    </section>
  )
}

export default function ReportCard({ slug, issueId }: { slug: string; issueId: number }) {
  const [report, setReport] = useState<RepairReport | null | undefined>(undefined)
  const [editing, setEditing] = useState(false)
  const [viewing, setViewing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api
      .ownedReport(slug, issueId)
      .then((loaded) => active && setReport(loaded))
      .catch((caught) => active && setReport(caught instanceof ApiError && caught.status === 404 ? null : undefined))
    return () => {
      active = false
    }
  }, [slug, issueId])

  if (report === undefined) return <div className={styles.card} aria-busy="true" style={{ height: 120 }} />
  if (report === null) return null

  if (editing) {
    return (
      <Editor
        slug={slug}
        report={report}
        onCancel={() => setEditing(false)}
        onSaved={(saved) => {
          setReport(saved)
          setEditing(false)
        }}
      />
    )
  }

  const sign = async () => {
    setBusy(true)
    setError('')
    try {
      setReport(await api.signReport(slug, issueId))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды')
    } finally {
      setBusy(false)
    }
  }

  const signed = report.status === 'signed'

  return (
    <section className={styles.card}>
      <div className={styles.cardHead}>
        <h3 className={styles.panelTitle}>Есеп № {report.number}</h3>
        <span className={`${styles.status} ${signed ? styles.statusSigned : styles.statusDraft}`}>
          {signed ? 'Расталды' : 'Жоба'}
        </span>
      </div>
      <ReportPreview report={report} />
      {!signed && report.total === 0 && <p className={styles.lead}>Жұмыс бағаларын «Өзгерту» арқылы толтырыңыз.</p>}
      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.actions}>
        <button type="button" className={signed ? styles.primary : styles.ghost} onClick={() => setViewing(true)}>
          <HugeiconsIcon icon={Download04Icon} size={18} strokeWidth={1.8} />
          PDF жүктеу
        </button>
        {!signed && (
          <>
            <button type="button" className={styles.ghost} disabled={busy} onClick={() => setEditing(true)}>
              Өзгерту
            </button>
            <button type="button" className={styles.primary} disabled={busy} onClick={sign}>
              {busy ? 'Расталуда…' : 'Растау'}
            </button>
          </>
        )}
      </div>
      {viewing && <ReportViewer report={report} onClose={() => setViewing(false)} />}
    </section>
  )
}
