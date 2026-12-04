import { Add01Icon, Cancel01Icon, Download04Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useState } from 'react'
import { ApiError, api } from '../api/client'
import type { RepairReport } from '../api/types'
import { DateField } from './Fields'
import { money } from './ReportDocument'
import styles from './ReportFlow.module.css'
import ReportPreview, { ReportViewer } from './ReportPreview'

interface Line {
  name: string
  unit: string
  quantity: string
  price: string
}

function toNumber(value: string): number {
  const parsed = Number(value.replace(',', '.').replace(/\s/g, ''))
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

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
  const [lines, setLines] = useState<Line[]>(() =>
    report.items.map((item) => ({
      name: item.name,
      unit: item.unit,
      quantity: String(item.quantity),
      price: item.price ? String(item.price) : '',
    })),
  )
  const [contractor, setContractor] = useState(report.contractor_name)
  const [contractorBin, setContractorBin] = useState(report.contractor_bin)
  const [contractNumber, setContractNumber] = useState(report.contract_number)
  const [contractDate, setContractDate] = useState(report.contract_date)
  const [text, setText] = useState(report.ai_text)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const subtotal = lines.reduce((sum, line) => sum + toNumber(line.quantity) * toNumber(line.price), 0)
  const vat = subtotal * (report.vat_rate / 100)
  const binInvalid = contractorBin !== '' && !/^\d{12}$/.test(contractorBin)
  const setLine = (index: number, patch: Partial<Line>) =>
    setLines((current) => current.map((line, at) => (at === index ? { ...line, ...patch } : line)))

  const save = async () => {
    const items = lines
      .filter((line) => line.name.trim())
      .map((line) => ({
        name: line.name.trim(),
        unit: line.unit.trim() || 'дана',
        quantity: toNumber(line.quantity),
        price: toNumber(line.price),
      }))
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

      <div className={styles.items}>
        <div className={`${styles.itemRow} ${styles.itemHead}`}>
          <span>Жұмыс атауы</span>
          <span>Бірлік</span>
          <span>Көлемі</span>
          <span>Бағасы, ₸</span>
          <span />
        </div>
        {lines.map((line, index) => (
          <div key={index} className={`${styles.itemRow} ${styles.field}`}>
            <input aria-label="Жұмыс атауы" value={line.name} onChange={(event) => setLine(index, { name: event.target.value })} />
            <input aria-label="Бірлік" value={line.unit} onChange={(event) => setLine(index, { unit: event.target.value })} />
            <input
              aria-label="Көлемі"
              inputMode="decimal"
              value={line.quantity}
              onChange={(event) => setLine(index, { quantity: event.target.value })}
            />
            <input
              aria-label="Бағасы"
              inputMode="decimal"
              placeholder="0"
              value={line.price}
              onChange={(event) => setLine(index, { price: event.target.value })}
            />
            <button
              type="button"
              className={styles.remove}
              aria-label="Жолды өшіру"
              onClick={() => setLines((current) => current.filter((_, at) => at !== index))}
            >
              <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className={styles.add}
          onClick={() => setLines((current) => [...current, { name: '', unit: 'м²', quantity: '1', price: '' }])}
        >
          <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2} /> Жол қосу
        </button>
      </div>

      <div className={styles.totals}>
        <span>
          Барлығы {money(subtotal)} ₸ · ҚҚС {report.vat_rate}% {money(vat)} ₸
        </span>
        <b>Жиыны {money(subtotal + vat)} ₸</b>
      </div>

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
