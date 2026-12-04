import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api } from '../api/client'
import type { IssueDetail } from '../api/types'
import ReportCard from './ReportCard'
import queue from './ModeratorQueue.module.css'
import styles from './OrganizationAction.module.css'

function ReportButton({ issue, onCancel }: { issue: IssueDetail; onCancel?: () => void }) {
  const navigate = useNavigate()
  return (
    <section className={queue.decision}>
      <h3 className={queue.decisionTitle}>Жұмыс аяқталды ма?</h3>
      <p className={styles.lead}>Жөндеу есебін жасаңыз: «кейін» фотосын ЖИ тексереді, есеп өзі толады.</p>
      <button
        className={queue.primary}
        type="button"
        onClick={() => navigate(`/organization?q=report&id=${issue.id}`)}
      >
        Есеп жасау
      </button>
      {onCancel && (
        <button className={queue.ghost} type="button" onClick={onCancel}>
          Бас тарту
        </button>
      )}
    </section>
  )
}

function StartCard({
  slug,
  issue,
  onDone,
  onResolve,
}: {
  slug: string
  issue: IssueDetail
  onDone: (message: string) => void
  onResolve: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const start = async () => {
    setBusy(true)
    setError('')
    try {
      await api.startWork(slug, issue.id)
      onDone(`«${issue.title}» жұмысқа алынды`)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды')
      setBusy(false)
    }
  }

  return (
    <section className={queue.decision}>
      <h3 className={queue.decisionTitle}>{issue.warranty_case ? 'Кепілдік бойынша тапсырма' : 'Жаңа тапсырма'}</h3>
      <p className={styles.lead}>
        {issue.warranty_case
          ? 'Бұл орын кепілдік мерзімінде қайта бұзылды. Жұмысты бұрынғы мердігер өз есебінен жасауы керек.'
          : 'Жұмысқа алғанда тұрғынға хабарлама барады.'}
      </p>
      {error && <p className={queue.error}>{error}</p>}
      <button className={queue.primary} type="button" disabled={busy} onClick={start}>
        Жұмысқа алу
      </button>
      <button className={queue.ghost} type="button" disabled={busy} onClick={onResolve}>
        Бірден есеп жасау
      </button>
    </section>
  )
}

export default function OrganizationAction({
  slug,
  issue,
  onDone,
}: {
  slug: string
  issue: IssueDetail
  onDone: (message: string) => void
}) {
  const [resolving, setResolving] = useState(false)

  if (issue.status === 'resolved') {
    return (
      <div className={queue.pad}>
        <ReportCard slug={slug} issueId={issue.id} />
      </div>
    )
  }
  if (issue.status !== 'assigned' && issue.status !== 'in_progress') return null

  return (
    <div className={queue.pad}>
      {issue.status === 'in_progress' || resolving ? (
        <ReportButton issue={issue} onCancel={issue.status === 'assigned' ? () => setResolving(false) : undefined} />
      ) : (
        <StartCard slug={slug} issue={issue} onDone={onDone} onResolve={() => setResolving(true)} />
      )}
    </div>
  )
}
