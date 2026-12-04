import { DocumentValidationIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { IssueDetail, Remark, RemarkTarget, RepairReport } from '../api/types'
import queue from './ModeratorQueue.module.css'
import { RemarkCard } from './RemarkList'
import { ReportViewer } from './ReportPreview'
import styles from './Remarks.module.css'

function RepairReportButton({ issueId }: { issueId: number }) {
  const [report, setReport] = useState<RepairReport | null>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let active = true
    api
      .publicReport(issueId)
      .then((loaded) => active && setReport(loaded))
      .catch(() => active && setReport(null))
    return () => {
      active = false
    }
  }, [issueId])

  if (!report) return null

  return (
    <>
      <button type="button" className={styles.ghost} onClick={() => setOpen(true)}>
        <HugeiconsIcon icon={DocumentValidationIcon} size={18} strokeWidth={1.8} />
        Жөндеу есебі № {report.number}
      </button>
      {open && <ReportViewer report={report} onClose={() => setOpen(false)} />}
    </>
  )
}

export default function AkimatPanel({ issue, onChanged }: { issue: IssueDetail; onChanged: () => void }) {
  const organization = issue.organization
  const [remarks, setRemarks] = useState<Remark[] | null>(null)
  const [target, setTarget] = useState<RemarkTarget>(organization ? 'organization' : 'moderator')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  useEffect(() => {
    let active = true
    api
      .akimatRemarks({ issueId: issue.id })
      .then((items) => active && setRemarks(items))
      .catch(() => active && setRemarks([]))
    return () => {
      active = false
    }
  }, [issue.id])

  const send = async () => {
    if (text.trim().length < 3) {
      setError('Ескерту мәтінін жазыңыз')
      return
    }
    setBusy(true)
    setError('')
    setSent(false)
    try {
      const created = await api.createRemark(issue.id, target, text.trim())
      setRemarks((current) => [created, ...(current ?? [])])
      setText('')
      setSent(true)
      onChanged()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Жіберу мүмкін болмады')
    } finally {
      setBusy(false)
    }
  }

  const replace = (next: Remark) => {
    setRemarks((current) => current?.map((item) => (item.id === next.id ? next : item)) ?? null)
    onChanged()
  }

  return (
    <div className={queue.pad}>
      <section className={styles.panel}>
        <div className={styles.panelHead}>
          <h3 className={styles.panelTitle}>Әкімдік ескертуі</h3>
        </div>
        <p className={styles.hint}>
          {organization ? `Жауапты мекеме: ${organization.name}.` : 'Шағым әлі мекемеге жіберілмеген.'} Ескерту тек
          қызметкерлерге көрінеді, тұрғынға көрсетілмейді.
        </p>

        <div className={styles.segment} role="radiogroup" aria-label="Кімге">
          <button
            type="button"
            role="radio"
            aria-checked={target === 'organization'}
            className={target === 'organization' ? styles.selected : undefined}
            disabled={!organization}
            onClick={() => setTarget('organization')}
          >
            {organization ? organization.name : 'Мекемеге'}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={target === 'moderator'}
            className={target === 'moderator' ? styles.selected : undefined}
            onClick={() => setTarget('moderator')}
          >
            Бақылаушыға
          </button>
        </div>

        <textarea
          className={styles.textarea}
          aria-label="Ескерту мәтіні"
          placeholder={
            target === 'organization'
              ? 'Мысалы: жұмыс мерзімі өтті, аяқталу күнін көрсетіңіз'
              : 'Мысалы: шағым неге қабылданбағанын түсіндіріңіз'
          }
          maxLength={1000}
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            setError('')
            setSent(false)
          }}
        />
        {error && <p className={styles.error}>{error}</p>}
        <div className={styles.actions}>
          {sent && <span className={styles.hint}>Жіберілді</span>}
          {issue.status === 'resolved' && <RepairReportButton issueId={issue.id} />}
          <button type="button" className={styles.primary} disabled={busy} onClick={send}>
            {busy ? 'Жіберілуде…' : 'Ескерту жіберу'}
          </button>
        </div>

        {remarks && remarks.length > 0 && (
          <div className={styles.stack}>
            {remarks.map((remark) => (
              <RemarkCard
                key={remark.id}
                remark={remark}
                compact
                onClose={async () => replace(await api.closeRemark(remark.id))}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
