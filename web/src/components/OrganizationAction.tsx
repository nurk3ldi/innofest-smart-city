import { Camera01Icon, Cancel01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useRef, useState } from 'react'
import { api } from '../api/client'
import type { IssueDetail } from '../api/types'
import { compressImage } from '../lib/image'
import queue from './ModeratorQueue.module.css'
import styles from './OrganizationAction.module.css'

const WARRANTY_OPTIONS = [
  { value: 12, label: '1 жыл' },
  { value: 24, label: '2 жыл' },
  { value: 36, label: '3 жыл' },
  { value: 48, label: '4 жыл' },
  { value: 60, label: '5 жыл' },
  { value: 0, label: 'Кепілдіксіз' },
]

function ResolveForm({
  slug,
  issue,
  onDone,
  onCancel,
}: {
  slug: string
  issue: IssueDetail
  onDone: (message: string) => void
  onCancel?: () => void
}) {
  const inherited = issue.warranty?.contractor ?? ''
  const [photo, setPhoto] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [contractor, setContractor] = useState(inherited || issue.contractor || '')
  const [warrantyMonths, setWarrantyMonths] = useState(36)
  const [contractorBin, setContractorBin] = useState('')
  const [contractNumber, setContractNumber] = useState('')
  const [contractDate, setContractDate] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [rejected, setRejected] = useState('')
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!photo) return
    const url = URL.createObjectURL(photo)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  const binInvalid = contractorBin.trim() !== '' && !/^\d{12}$/.test(contractorBin.trim())

  const submit = async () => {
    if (!photo) {
      setError('«Кейін» фотосын жүктеңіз')
      return
    }
    if (binInvalid) return
    setBusy(true)
    setError('')
    setRejected('')
    try {
      const afterPhoto = await compressImage(photo)
      const result = await api.resolveIssue(slug, issue.id, {
        afterPhoto,
        note,
        contractor: inherited ? '' : contractor,
        warrantyMonths,
        contractorBin,
        contractNumber,
        contractDate,
      })
      if (!result.accepted) {
        setRejected(result.verification?.comment || 'ЖИ мәселе әлі шешілмеген деп есептейді')
        setBusy(false)
        return
      }
      onDone(
        result.report_available
          ? `«${issue.title}» шешілді · жөндеу есебі дайындалды`
          : `«${issue.title}» шешілді`,
      )
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды')
      setBusy(false)
    }
  }

  return (
    <section className={queue.decision}>
      <h3 className={queue.decisionTitle}>Жұмыс аяқталды</h3>

      <input
        ref={input}
        className={styles.hidden}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) {
            setPhoto(file)
            setError('')
            setRejected('')
          }
          event.target.value = ''
        }}
      />
      {preview ? (
        <div className={styles.preview}>
          <img src={preview} alt="Кейінгі фото" />
          <span className={styles.previewLabel}>Кейін</span>
          <button
            className={styles.remove}
            type="button"
            aria-label="Фотоны алып тастау"
            disabled={busy}
            onClick={() => {
              setPhoto(null)
              setPreview('')
            }}
          >
            <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={2} />
          </button>
        </div>
      ) : (
        <button className={styles.pick} type="button" onClick={() => input.current?.click()}>
          <HugeiconsIcon icon={Camera01Icon} size={26} strokeWidth={1.6} />
          <span>«Кейін» фотосы</span>
          <small>ЖИ оны бұрынғы фотомен салыстырады</small>
        </button>
      )}

      <div className={queue.edit}>
        <label className={`${queue.field} ${queue.wide}`}>
          <span>Мердігер</span>
          <input
            className={styles.input}
            value={inherited || contractor}
            disabled={Boolean(inherited)}
            placeholder="«Компания» ЖШС"
            maxLength={200}
            onChange={(event) => setContractor(event.target.value)}
          />
          {inherited && <small className={styles.hint}>Кепілдік жағдайы — жұмыс бұрынғы мердігердің есебінен</small>}
        </label>
        <label className={queue.field}>
          <span>Кепілдік мерзімі</span>
          <select value={warrantyMonths} onChange={(event) => setWarrantyMonths(Number(event.target.value))}>
            {WARRANTY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className={queue.field}>
          <span>Мердігер БСН</span>
          <input
            className={`${styles.input} ${binInvalid ? styles.invalid : ''}`}
            inputMode="numeric"
            maxLength={12}
            placeholder="12 цифр"
            value={contractorBin}
            onChange={(event) => setContractorBin(event.target.value.replace(/\D/g, ''))}
          />
        </label>
        <label className={queue.field}>
          <span>Шарт №</span>
          <input
            className={styles.input}
            maxLength={60}
            value={contractNumber}
            onChange={(event) => setContractNumber(event.target.value)}
          />
        </label>
        <label className={queue.field}>
          <span>Шарт күні</span>
          <input
            className={styles.input}
            type="date"
            value={contractDate}
            onChange={(event) => setContractDate(event.target.value)}
          />
        </label>
        <label className={`${queue.field} ${queue.wide}`}>
          <span>Жазба</span>
          <textarea
            className={queue.textarea}
            rows={2}
            maxLength={1000}
            placeholder="Не істелді (міндетті емес)"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </label>
      </div>

      {rejected && (
        <p className={styles.rejected}>
          <b>ЖИ қабылдамады:</b> {rejected}
        </p>
      )}
      {error && <p className={queue.error}>{error}</p>}

      <button className={queue.primary} type="button" disabled={busy || binInvalid} onClick={submit}>
        {busy ? 'ЖИ фотоларды салыстырып жатыр…' : 'Шешілді деп белгілеу'}
      </button>
      {onCancel && (
        <button className={queue.ghost} type="button" disabled={busy} onClick={onCancel}>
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
        Бірден шешілді деп белгілеу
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

  if (issue.status !== 'assigned' && issue.status !== 'in_progress') return null

  return (
    <div className={queue.pad}>
      {issue.status === 'in_progress' || resolving ? (
        <ResolveForm
          slug={slug}
          issue={issue}
          onDone={onDone}
          onCancel={issue.status === 'assigned' ? () => setResolving(false) : undefined}
        />
      ) : (
        <StartCard slug={slug} issue={issue} onDone={onDone} onResolve={() => setResolving(true)} />
      )}
    </div>
  )
}
