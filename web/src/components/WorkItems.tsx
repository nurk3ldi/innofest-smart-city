import { Add01Icon, Cancel01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import type { RepairReport, ReportItem } from '../api/types'
import { money } from './ReportDocument'
import styles from './ReportFlow.module.css'

export interface Line {
  name: string
  unit: string
  quantity: string
  price: string
}

export function toNumber(value: string): number {
  const parsed = Number(value.replace(',', '.').replace(/\s/g, ''))
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

export function linesOf(report: RepairReport): Line[] {
  return report.items.map((item) => ({
    name: item.name,
    unit: item.unit,
    quantity: String(item.quantity),
    price: item.price ? String(item.price) : '',
  }))
}

export function itemsOf(lines: Line[]) {
  return lines
    .filter((line) => line.name.trim())
    .map((line) => ({
      name: line.name.trim(),
      unit: line.unit.trim() || 'дана',
      quantity: toNumber(line.quantity),
      price: toNumber(line.price),
    }))
}

const round2 = (value: number) => Math.round(value * 100) / 100

export function withLines(report: RepairReport, lines: Line[]): RepairReport {
  const items: ReportItem[] = itemsOf(lines).map((item, index) => ({
    ...item,
    number: index + 1,
    cost: round2(item.quantity * item.price),
  }))
  const subtotal = round2(items.reduce((sum, item) => sum + item.cost, 0))
  const vat = round2(subtotal * (report.vat_rate / 100))
  return { ...report, items, subtotal, vat, total: round2(subtotal + vat) }
}

export default function WorkItems({
  lines,
  vatRate,
  onChange,
}: {
  lines: Line[]
  vatRate: number
  onChange: (lines: Line[]) => void
}) {
  const subtotal = lines.reduce((sum, line) => sum + toNumber(line.quantity) * toNumber(line.price), 0)
  const vat = subtotal * (vatRate / 100)
  const setLine = (index: number, patch: Partial<Line>) =>
    onChange(lines.map((line, at) => (at === index ? { ...line, ...patch } : line)))

  return (
    <>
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
            <input aria-label="Жұмыс атауы" placeholder="Жұмыс атауы" value={line.name} onChange={(event) => setLine(index, { name: event.target.value })} />
            <input aria-label="Бірлік" placeholder="м²" value={line.unit} onChange={(event) => setLine(index, { unit: event.target.value })} />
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
              onClick={() => onChange(lines.filter((_, at) => at !== index))}
            >
              <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className={styles.add}
          onClick={() => onChange([...lines, { name: '', unit: 'м²', quantity: '1', price: '' }])}
        >
          <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2} /> Жол қосу
        </button>
      </div>

      <div className={styles.totals}>
        <span>
          Барлығы {money(subtotal)} ₸ · ҚҚС {vatRate}% {money(vat)} ₸
        </span>
        <b>Жиыны {money(subtotal + vat)} ₸</b>
      </div>
    </>
  )
}
