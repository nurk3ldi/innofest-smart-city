import { ArrowDown01Icon, ArrowLeft01Icon, ArrowRight01Icon, Calendar03Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { type RefObject, useEffect, useRef, useState } from 'react'
import styles from './Fields.module.css'

function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return
    const onDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) close()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [ref, open, close])
}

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
  const [open, setOpen] = useState(false)
  const [focus, setFocus] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const close = useRef(() => setOpen(false)).current
  useDismiss(root, open, close)
  const current = options.find((option) => option.value === value)

  const show = () => {
    setFocus(Math.max(0, options.findIndex((option) => option.value === value)))
    setOpen(true)
  }

  const pick = (next: T) => {
    onChange(next)
    setOpen(false)
  }

  return (
    <div ref={root} className={styles.root}>
      <button
        type="button"
        className={`${styles.trigger} ${open ? styles.open : ''}`}
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            if (!open) return show()
            const step = event.key === 'ArrowDown' ? 1 : -1
            setFocus((index) => (index + step + options.length) % options.length)
          } else if (event.key === 'Enter' && open) {
            event.preventDefault()
            pick(options[focus].value)
          }
        }}
      >
        <span>{current?.label ?? ''}</span>
        <HugeiconsIcon className={styles.chevron} icon={ArrowDown01Icon} size={18} strokeWidth={2} />
      </button>
      {open && (
        <ul className={styles.menu} role="listbox" aria-label={label}>
          {options.map((option, index) => (
            <li key={String(option.value)}>
              <button
                type="button"
                role="option"
                aria-selected={option.value === value}
                className={`${styles.option} ${index === focus ? styles.focused : ''}`}
                onMouseEnter={() => setFocus(index)}
                onClick={() => pick(option.value)}
              >
                {option.label}
                {option.value === value && <HugeiconsIcon icon={Tick02Icon} size={16} strokeWidth={2.2} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const MONTHS = [
  'Қаңтар',
  'Ақпан',
  'Наурыз',
  'Сәуір',
  'Мамыр',
  'Маусым',
  'Шілде',
  'Тамыз',
  'Қыркүйек',
  'Қазан',
  'Қараша',
  'Желтоқсан',
]
const WEEKDAYS = ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб', 'Жс']

const pad = (value: number) => String(value).padStart(2, '0')
const isoOf = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

function toText(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  return match ? `${match[3]}.${match[2]}.${match[1]}` : ''
}

function toIso(text: string): string | null {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(text)
  if (!match) return null
  const [, day, month, year] = match
  const date = new Date(Number(year), Number(month) - 1, Number(day))
  if (date.getDate() !== Number(day) || date.getMonth() !== Number(month) - 1) return null
  return isoOf(date)
}

function mask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8)
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('.')
}

function Calendar({ value, onPick }: { value: string; onPick: (iso: string) => void }) {
  const today = isoOf(new Date())
  const base = value ? new Date(`${value}T00:00:00`) : new Date()
  const [month, setMonth] = useState(new Date(base.getFullYear(), base.getMonth(), 1))
  const offset = (month.getDay() + 6) % 7
  const days = Array.from({ length: 42 }, (_, index) => new Date(month.getFullYear(), month.getMonth(), index - offset + 1))
  const shift = (step: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1))

  return (
    <div className={styles.calendar} role="dialog" aria-label="Күнтізбе">
      <div className={styles.calendarHead}>
        <button type="button" className={styles.nav} aria-label="Алдыңғы ай" onClick={() => shift(-1)}>
          <HugeiconsIcon icon={ArrowLeft01Icon} size={18} strokeWidth={2} />
        </button>
        <b>
          {MONTHS[month.getMonth()]} {month.getFullYear()}
        </b>
        <button type="button" className={styles.nav} aria-label="Келесі ай" onClick={() => shift(1)}>
          <HugeiconsIcon icon={ArrowRight01Icon} size={18} strokeWidth={2} />
        </button>
      </div>
      <div className={styles.grid}>
        {WEEKDAYS.map((day) => (
          <span key={day} className={styles.weekday}>
            {day}
          </span>
        ))}
        {days.map((day) => {
          const iso = isoOf(day)
          const outside = day.getMonth() !== month.getMonth()
          return (
            <button
              key={iso}
              type="button"
              className={`${styles.day} ${outside ? styles.outside : ''} ${iso === today ? styles.today : ''} ${iso === value ? styles.selected : ''}`}
              onClick={() => onPick(iso)}
            >
              <span className="num">{day.getDate()}</span>
            </button>
          )
        })}
      </div>
      <div className={styles.calendarFoot}>
        {value && (
          <button type="button" onClick={() => onPick('')}>
            Тазалау
          </button>
        )}
        <button type="button" className={styles.todayButton} onClick={() => onPick(today)}>
          Бүгін
        </button>
      </div>
    </div>
  )
}

export function DateField({ value, onChange, label }: { value: string; onChange: (iso: string) => void; label?: string }) {
  const [text, setText] = useState(() => toText(value))
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const close = useRef(() => setOpen(false)).current
  useDismiss(root, open, close)

  useEffect(() => {
    setText((current) => (toIso(current) === value || (!value && !toIso(current)) ? current : toText(value)))
  }, [value])

  const invalid = text.length === 10 && toIso(text) === null

  return (
    <div ref={root} className={styles.root}>
      <input
        aria-label={label}
        className={`${styles.input} ${invalid ? styles.invalid : ''} ${open ? styles.open : ''}`}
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
        className={`${styles.iconButton} ${open ? styles.iconActive : ''}`}
        aria-label="Күнтізбе"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <HugeiconsIcon icon={Calendar03Icon} size={18} strokeWidth={1.8} />
      </button>
      {open && (
        <Calendar
          value={value}
          onPick={(iso) => {
            setText(toText(iso))
            onChange(iso)
            setOpen(false)
          }}
        />
      )}
    </div>
  )
}
