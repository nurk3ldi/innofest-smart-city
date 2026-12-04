import { ArrowDown01Icon, Calendar03Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useRef, useState } from 'react'
import styles from './ReportFlow.module.css'

export function SelectField<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  label?: string
}) {
  return (
    <span className={styles.control}>
      <select
        aria-label={label}
        value={String(value)}
        onChange={(event) => {
          const found = options.find((option) => String(option.value) === event.target.value)
          if (found) onChange(found.value)
        }}
      >
        {options.map((option) => (
          <option key={String(option.value)} value={String(option.value)}>
            {option.label}
          </option>
        ))}
      </select>
      <HugeiconsIcon className={styles.controlIcon} icon={ArrowDown01Icon} size={18} strokeWidth={2} />
    </span>
  )
}

function toText(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  return match ? `${match[3]}.${match[2]}.${match[1]}` : ''
}

function toIso(text: string): string | null {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(text)
  if (!match) return null
  const [, day, month, year] = match
  const date = new Date(`${year}-${month}-${day}T00:00:00`)
  if (Number.isNaN(date.getTime()) || date.getDate() !== Number(day)) return null
  return `${year}-${month}-${day}`
}

function mask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8)
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('.')
}

export function DateField({ value, onChange, label }: { value: string; onChange: (iso: string) => void; label?: string }) {
  const [text, setText] = useState(() => toText(value))
  const picker = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setText((current) => (toIso(current) === value || (!value && !toIso(current)) ? current : toText(value)))
  }, [value])

  const invalid = text.length === 10 && toIso(text) === null

  return (
    <span className={styles.control}>
      <input
        aria-label={label}
        className={invalid ? styles.invalid : undefined}
        inputMode="numeric"
        placeholder="кк.аа.жжжж"
        value={text}
        onChange={(event) => {
          const next = mask(event.target.value)
          setText(next)
          const iso = toIso(next)
          if (iso) onChange(iso)
          else if (!next) onChange('')
        }}
      />
      <button
        type="button"
        className={styles.controlButton}
        aria-label="Күнтізбе"
        onClick={() => picker.current?.showPicker?.()}
      >
        <HugeiconsIcon icon={Calendar03Icon} size={18} strokeWidth={1.8} />
      </button>
      <input
        ref={picker}
        className={styles.picker}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        value={value}
        onChange={(event) => {
          setText(toText(event.target.value))
          onChange(event.target.value)
        }}
      />
    </span>
  )
}
