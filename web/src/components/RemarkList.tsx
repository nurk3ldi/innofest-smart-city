import { useEffect, useState } from 'react'
import type { Remark, RemarkStatus } from '../api/types'
import styles from './Remarks.module.css'

const STATUS_LABEL: Record<RemarkStatus, string> = {
  open: 'Жауап күтілуде',
  answered: 'Жауап берілді',
  closed: 'Жабылды',
}

const pad = (value: number) => String(value).padStart(2, '0')

function formatDate(value: string): string {
  const date = new Date(value)
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} · ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function remarkTargetLabel(remark: Remark): string {
  return remark.target === 'moderator' ? 'Бақылаушыға' : (remark.organization?.name ?? 'Мекемеге')
}

function AnswerForm({ onAnswer }: { onAnswer: (text: string) => Promise<void> }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const send = async () => {
    if (text.trim().length < 2) {
      setError('Жауапты жазыңыз')
      return
    }
    setBusy(true)
    setError('')
    try {
      await onAnswer(text.trim())
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Жіберу мүмкін болмады')
      setBusy(false)
    }
  }

  return (
    <div className={styles.form}>
      <textarea
        className={styles.textarea}
        aria-label="Жауап"
        placeholder="Не істелді немесе не істелетінін жазыңыз"
        maxLength={1000}
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setError('')
        }}
      />
      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.actions}>
        <button type="button" className={styles.primary} disabled={busy} onClick={send}>
          {busy ? 'Жіберілуде…' : 'Жауап беру'}
        </button>
      </div>
    </div>
  )
}

export function RemarkCard({
  remark,
  compact = false,
  onOpenIssue,
  onAnswer,
  onClose,
}: {
  remark: Remark
  compact?: boolean
  onOpenIssue?: (remark: Remark) => void
  onAnswer?: (text: string) => Promise<void>
  onClose?: () => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const close = async () => {
    if (!onClose) return
    setBusy(true)
    setError('')
    try {
      await onClose()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды')
      setBusy(false)
    }
  }

  return (
    <article className={`${styles.card} ${compact ? styles.compact : ''}`}>
      <div className={styles.head}>
        <span className={styles.chip}>
          {remark.organization && remark.target === 'organization' && (
            <i className={styles.dot} style={{ background: remark.organization.color }} />
          )}
          {remarkTargetLabel(remark)}
        </span>
        <span className={`${styles.chip} ${styles[remark.status]}`}>{STATUS_LABEL[remark.status]}</span>
        <span className={styles.date}>{formatDate(remark.created_at)}</span>
      </div>

      {onOpenIssue && (
        <button type="button" className={styles.issue} onClick={() => onOpenIssue(remark)}>
          <b>{remark.issue_title}</b>
          <span>
            № {remark.issue_id} · {remark.issue_status_label}
          </span>
        </button>
      )}

      <p className={styles.quote}>
        <small>{remark.author_name}</small>
        {remark.text}
      </p>

      {remark.response && (
        <p className={`${styles.quote} ${styles.reply}`}>
          <small>Жауап{remark.answered_at ? ` · ${formatDate(remark.answered_at)}` : ''}</small>
          {remark.response}
        </p>
      )}

      {onAnswer && remark.status === 'open' && <AnswerForm onAnswer={onAnswer} />}

      {error && <p className={styles.error}>{error}</p>}
      {onClose && remark.status !== 'closed' && (
        <div className={styles.actions}>
          <button type="button" className={remark.status === 'answered' ? styles.primary : styles.ghost} disabled={busy} onClick={close}>
            {busy ? 'Жабылуда…' : remark.status === 'answered' ? 'Қабылдау' : 'Жабу'}
          </button>
        </div>
      )}
    </article>
  )
}

type Filter = '' | RemarkStatus

export default function RemarkList({
  load,
  initial,
  emptyText,
  onOpenIssue,
  answer,
  close,
  onChanged,
}: {
  load: () => Promise<Remark[]>
  initial: Filter
  emptyText: string
  onOpenIssue: (remark: Remark) => void
  answer?: (id: number, text: string) => Promise<Remark>
  close?: (id: number) => Promise<Remark>
  onChanged?: () => void
}) {
  const [remarks, setRemarks] = useState<Remark[] | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [filter, setFilter] = useState<Filter>(initial)

  useEffect(() => {
    let active = true
    setError(false)
    load()
      .then((items) => active && setRemarks(items))
      .catch(() => active && setError(true))
    return () => {
      active = false
    }
  }, [attempt])

  const replace = (next: Remark) => {
    setRemarks((current) => current?.map((item) => (item.id === next.id ? next : item)) ?? null)
    onChanged?.()
  }

  if (error) {
    return (
      <div className={styles.empty}>
        <p>Ескертулерді жүктеу мүмкін болмады</p>
        <button type="button" className={styles.ghost} onClick={() => setAttempt((value) => value + 1)}>
          Қайталау
        </button>
      </div>
    )
  }

  if (!remarks) {
    return (
      <div className={styles.list} aria-busy="true">
        {[0, 1, 2].map((index) => (
          <div key={index} className={styles.skeleton} />
        ))}
      </div>
    )
  }

  const count = (status: Filter) => (status ? remarks.filter((item) => item.status === status).length : remarks.length)
  const tabs: { value: Filter; label: string }[] = [
    { value: 'open', label: 'Жауап күтілуде' },
    { value: 'answered', label: 'Жауап берілді' },
    { value: 'closed', label: 'Жабылды' },
    { value: '', label: 'Барлығы' },
  ]
  const visible = filter ? remarks.filter((item) => item.status === filter) : remarks

  return (
    <div className={styles.wrap}>
      <div className={styles.tabs} role="tablist" aria-label="Ескерту күйі">
        {tabs.map((tab) => (
          <button
            key={tab.value || 'all'}
            type="button"
            role="tab"
            aria-selected={filter === tab.value}
            className={`${styles.tab} ${filter === tab.value ? styles.tabActive : ''}`}
            onClick={() => setFilter(tab.value)}
          >
            {tab.label}
            <span className={`${styles.tabCount} num`}>{count(tab.value)}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className={styles.empty}>
          <p>{remarks.length === 0 ? emptyText : 'Бұл бөлімде ескерту жоқ'}</p>
        </div>
      ) : (
        <ul className={styles.list}>
          {visible.map((remark) => (
            <li key={remark.id}>
              <RemarkCard
                remark={remark}
                onOpenIssue={onOpenIssue}
                onAnswer={answer ? async (text) => replace(await answer(remark.id, text)) : undefined}
                onClose={close ? async () => replace(await close(remark.id)) : undefined}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
