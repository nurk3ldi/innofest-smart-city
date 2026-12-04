import { Camera01Icon, CheckmarkCircle02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { ApiError, api } from '../api/client'
import type { IssueDetail, OrganizationProfile, RepairReport } from '../api/types'
import { compressImage } from '../lib/image'
import { DateField, SelectField } from './Fields'
import ReportPreview from './ReportPreview'
import WorkItems, { itemsOf, type Line, linesOf, withLines } from './WorkItems'
import { formatDay, money } from './ReportDocument'
import styles from './ReportFlow.module.css'

const STEPS = ['Деректемелер', 'Жұмыс', 'Растау']

const WARRANTY_OPTIONS = [
  { value: 12, label: '1 жыл' },
  { value: 24, label: '2 жыл' },
  { value: 36, label: '3 жыл' },
  { value: 48, label: '4 жыл' },
  { value: 60, label: '5 жыл' },
  { value: 0, label: 'Кепілдіксіз' },
]

function Stepper({ step, reached, onStep }: { step: number; reached: number; onStep: (step: number) => void }) {
  return (
    <ol className={styles.stepper}>
      {STEPS.map((label, index) => (
        <li key={label}>
          <button
            type="button"
            className={`${styles.step} ${index === step ? styles.stepActive : ''} ${index < step ? styles.stepDone : ''}`}
            disabled={index > reached}
            aria-current={index === step ? 'step' : undefined}
            onClick={() => onStep(index)}
          >
            <span className={styles.stepNumber}>
              {index < step ? <HugeiconsIcon icon={CheckmarkCircle02Icon} size={16} strokeWidth={2} /> : index + 1}
            </span>
            {label}
          </button>
        </li>
      ))}
    </ol>
  )
}

function RequisitesStep({
  profile,
  onEdit,
  onNext,
}: {
  profile: OrganizationProfile
  onEdit: () => void
  onNext: () => void
}) {
  if (!profile.complete) {
    return (
      <section className={styles.panel}>
        <h2 className={styles.panelTitle}>Мекеме деректемелері толтырылмаған</h2>
        <p className={styles.lead}>
          Есептегі «Тапсырыс беруші» бөлімі деректемелерден толады. Оларды профильде бір рет толтырсаңыз, кейінгі есептерге
          автоматты түрде қойылады.
        </p>
        <button type="button" className={styles.primary} onClick={onEdit}>
          Деректемелерді толтыру
        </button>
      </section>
    )
  }

  return (
    <section className={styles.panel}>
      <div className={styles.panelHead}>
        <h2 className={styles.panelTitle}>Тапсырыс беруші</h2>
        <span className={styles.auto}>Профильден алынды</span>
      </div>
      <dl className={styles.facts}>
        <div className={styles.wide}>
          <dt>Заңды атауы</dt>
          <dd>{profile.legal_name}</dd>
        </div>
        <div>
          <dt>БСН</dt>
          <dd>{profile.bin}</dd>
        </div>
        <div>
          <dt>Телефон</dt>
          <dd>{profile.phone || '—'}</dd>
        </div>
        <div className={styles.wide}>
          <dt>Мекенжайы</dt>
          <dd>{profile.address}</dd>
        </div>
        <div className={styles.wide}>
          <dt>Қабылдайтын басшы</dt>
          <dd>
            {profile.head_position}, {profile.head_name}
          </dd>
        </div>
      </dl>
      <div className={`${styles.actions} ${styles.actionsEnd}`}>
        <button type="button" className={styles.primary} onClick={onNext}>
          Келесі
        </button>
        <button type="button" className={styles.ghost} onClick={onEdit}>
          Өзгерту
        </button>
      </div>
    </section>
  )
}

interface WorkForm {
  contractor: string
  warrantyMonths: number
  contractorBin: string
  contractNumber: string
  contractDate: string
  note: string
}

function WorkStep({
  slug,
  issue,
  report,
  onPrepared,
  onNext,
}: {
  slug: string
  issue: IssueDetail
  report: RepairReport | null
  onPrepared: (report: RepairReport | null) => void
  onNext: () => void
}) {
  const inherited = issue.warranty?.contractor ?? ''
  const [form, setForm] = useState<WorkForm>(() => ({
    contractor: report?.contractor_name || inherited || issue.contractor || '',
    warrantyMonths: report?.warranty_months ?? 36,
    contractorBin: report?.contractor_bin ?? '',
    contractNumber: report?.contract_number ?? '',
    contractDate: report?.contract_date ?? '',
    note: report?.note ?? '',
  }))
  const [photo, setPhoto] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [rejected, setRejected] = useState('')
  const [dirty, setDirty] = useState(false)
  const [lines, setLines] = useState<Line[]>(() => (report ? linesOf(report) : []))
  const [linesDirty, setLinesDirty] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setLines(report ? linesOf(report) : [])
    setLinesDirty(false)
  }, [report])

  useEffect(() => {
    if (!photo) return
    const url = URL.createObjectURL(photo)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  const shownPhoto = preview || report?.after_photo_url || ''
  const binInvalid = form.contractorBin !== '' && !/^\d{12}$/.test(form.contractorBin)
  const contractorMissing = !inherited && !form.contractor.trim()

  const update = (patch: Partial<WorkForm>) => {
    setForm((current) => ({ ...current, ...patch }))
    setDirty(true)
  }

  const next = async () => {
    if (!report || !linesDirty) return onNext()
    const items = itemsOf(lines)
    if (!items.length) {
      setError('Кемінде бір жұмыс түрін жазыңыз')
      return
    }
    setBusy(true)
    setError('')
    try {
      onPrepared(await api.updateReport(slug, issue.id, { items }))
      onNext()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Сақтау мүмкін болмады')
    } finally {
      setBusy(false)
    }
  }

  const prepare = async () => {
    if (!photo && !report) {
      setError('«Кейін» фотосын жүктеңіз')
      return
    }
    if (contractorMissing || binInvalid) {
      setError(contractorMissing ? 'Мердігерді көрсетіңіз' : 'БСН 12 цифрдан тұрады')
      return
    }
    setBusy(true)
    setError('')
    setRejected('')
    try {
      let afterPhoto: Blob
      if (photo) afterPhoto = await compressImage(photo)
      else afterPhoto = await (await fetch(report!.after_photo_url!)).blob()
      const result = await api.prepareReport(slug, issue.id, {
        afterPhoto,
        note: form.note,
        contractor: inherited ? '' : form.contractor,
        warrantyMonths: form.warrantyMonths,
        contractorBin: form.contractorBin,
        contractNumber: form.contractNumber,
        contractDate: form.contractDate,
      })
      if (!result.accepted) {
        setRejected(result.verification?.comment || 'ЖИ жұмыс әлі аяқталмаған деп есептейді')
        onPrepared(null)
      } else {
        onPrepared(result.report)
        setDirty(false)
        setPhoto(null)
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.workGrid}>
      <section className={styles.previewCol}>
        {report && !dirty ? (
          <ReportPreview report={withLines(report, lines)} />
        ) : (
          <div className={styles.previewEmpty}>
            {busy ? (
              <>
                <span className={styles.spinner} />
                <b>ЖИ фотоларды салыстырып, есепті жазып жатыр…</b>
                <span>Әдетте 10–30 секунд</span>
              </>
            ) : (
              <>
                <b>Есептің алдын ала көрінісі</b>
                <span>
                  {report
                    ? 'Деректер өзгерді — есепті қайта жасаңыз'
                    : '«Кейін» фотосын жүктеп, «Есепті жасау» батырмасын басыңыз'}
                </span>
              </>
            )}
          </div>
        )}
        {report && !dirty && report.fix_comment && (
          <p className={styles.aiNote}>
            <b>ЖИ тексерісі:</b> {report.fix_comment}
          </p>
        )}
      </section>

      <section className={styles.panel}>
        <input
          ref={input}
          className={styles.hidden}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) {
              setPhoto(file)
              setDirty(true)
              setError('')
              setRejected('')
            }
          }}
        />
        {shownPhoto ? (
          <div className={styles.photo}>
            <img src={shownPhoto} alt="Жұмыстан кейінгі фото" />
            <span className={styles.photoLabel}>Кейін</span>
            <button
              type="button"
              className={styles.photoChange}
              disabled={busy}
              onClick={() => input.current?.click()}
            >
              Ауыстыру
            </button>
          </div>
        ) : (
          <button type="button" className={styles.pick} onClick={() => input.current?.click()}>
            <HugeiconsIcon icon={Camera01Icon} size={26} strokeWidth={1.6} />
            <b>«Кейін» фотосы</b>
            <span>Жөндеуден кейінгі орын, «бұрын» фотосымен бір бұрыштан</span>
          </button>
        )}

        <div className={styles.form}>
          <label className={`${styles.field} ${styles.wide}`}>
            <span>Мердігер</span>
            <input
              value={inherited || form.contractor}
              disabled={Boolean(inherited)}
              placeholder="«Компания» ЖШС"
              maxLength={200}
              onChange={(event) => update({ contractor: event.target.value })}
            />
            {inherited && <small className={styles.warn}>Кепілдік жағдайы — жұмыс бұрынғы мердігердің есебінен</small>}
          </label>
          <label className={styles.field}>
            <span>Мердігер БСН</span>
            <input
              className={binInvalid ? styles.invalid : undefined}
              inputMode="numeric"
              maxLength={12}
              placeholder="12 цифр"
              value={form.contractorBin}
              onChange={(event) => update({ contractorBin: event.target.value.replace(/\D/g, '') })}
            />
          </label>
          <label className={styles.field}>
            <span>Кепілдік мерзімі</span>
            <SelectField
              label="Кепілдік мерзімі"
              value={form.warrantyMonths}
              options={WARRANTY_OPTIONS}
              onChange={(warrantyMonths) => update({ warrantyMonths })}
            />
          </label>
          <label className={styles.field}>
            <span>Шарт №</span>
            <input
              maxLength={60}
              value={form.contractNumber}
              onChange={(event) => update({ contractNumber: event.target.value })}
            />
          </label>
          <label className={styles.field}>
            <span>Шарт күні</span>
            <DateField label="Шарт күні" value={form.contractDate} onChange={(contractDate) => update({ contractDate })} />
          </label>
          <label className={`${styles.field} ${styles.wide}`}>
            <span>Не істелді (міндетті емес)</span>
            <textarea
              rows={2}
              maxLength={1000}
              placeholder="Мысалы: 12 м² асфальт қайта төселді"
              value={form.note}
              onChange={(event) => update({ note: event.target.value })}
            />
          </label>
        </div>

        {report && !dirty && (
          <div className={styles.worksBlock}>
            <h3 className={styles.panelTitle}>Орындалған жұмыстар</h3>
            <WorkItems
              lines={lines}
              vatRate={report.vat_rate}
              onChange={(changed) => {
                setLines(changed)
                setLinesDirty(true)
              }}
            />
          </div>
        )}

        {rejected && (
          <p className={styles.rejected}>
            <b>ЖИ қабылдамады:</b> {rejected}
          </p>
        )}
        {error && <p className={styles.error}>{error}</p>}

        <div className={`${styles.actions} ${styles.actionsEnd}`}>
          {report && !dirty ? (
            <button type="button" className={styles.primary} disabled={busy} onClick={next}>
              {busy ? 'Сақталуда…' : 'Келесі'}
            </button>
          ) : (
            <button type="button" className={styles.primary} disabled={busy} onClick={prepare}>
              {busy ? 'ЖИ тексеріп жатыр…' : report ? 'Есепті қайта жасау' : 'Есепті жасау'}
            </button>
          )}
        </div>
      </section>
    </div>
  )
}

function ConfirmStep({
  slug,
  report,
  onDone,
}: {
  slug: string
  report: RepairReport
  onDone: (report: RepairReport) => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    setBusy(true)
    setError('')
    try {
      onDone(await api.submitReport(slug, report.issue_id))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды')
      setBusy(false)
    }
  }

  return (
    <div className={styles.workGrid}>
      <section className={styles.previewCol}>
        <ReportPreview report={report} />
      </section>
      <section className={styles.panel}>
        <h2 className={styles.panelTitle}>Растау</h2>
        <dl className={styles.facts}>
          <div className={styles.wide}>
            <dt>Мердігер</dt>
            <dd>{report.contractor_name || '—'}</dd>
          </div>
          <div>
            <dt>Жұмыс түрлері</dt>
            <dd>{report.items.length}</dd>
          </div>
          <div>
            <dt>Кепілдік</dt>
            <dd>{report.warranty_until ? `${formatDay(report.warranty_until)} дейін` : 'Жоқ'}</dd>
          </div>
          <div className={styles.wide}>
            <dt>Жиыны</dt>
            <dd>{report.total > 0 ? `${money(report.total)} ₸` : 'Бағалар кейін толтырылады'}</dd>
          </div>
        </dl>
        <p className={styles.lead}>
          Растағанда шағым «Шешілді» болады, тұрғындарға хабарлама кетеді. Есеп жоба ретінде сақталады: шағым бетінде оны
          өзгертіп, бағаларын толтырып, соңында қол қоясыз.
        </p>
        {error && <p className={styles.error}>{error}</p>}
        <div className={`${styles.actions} ${styles.actionsEnd}`}>
          <button type="button" className={styles.primary} disabled={busy} onClick={submit}>
            {busy ? 'Жіберілуде…' : 'Растау'}
          </button>
        </div>
      </section>
    </div>
  )
}

export default function ReportWizard({ slug, issueId }: { slug: string; issueId: number }) {
  const navigate = useNavigate()
  const [issue, setIssue] = useState<IssueDetail | null>(null)
  const [profile, setProfile] = useState<OrganizationProfile | null>(null)
  const [report, setReport] = useState<RepairReport | null>(null)
  const [step, setStep] = useState(0)
  const [failed, setFailed] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      api.getIssue(issueId),
      api.profile(slug),
      api.ownedReport(slug, issueId).catch((caught) => {
        if (caught instanceof ApiError && caught.status === 404) return null
        throw caught
      }),
    ])
      .then(([loadedIssue, loadedProfile, loadedReport]) => {
        if (!active) return
        if (loadedReport && loadedReport.status !== 'pending') {
          navigate(`/organization?q=resolved&id=${issueId}`, { replace: true })
          return
        }
        if (loadedIssue.status !== 'assigned' && loadedIssue.status !== 'in_progress') {
          setFailed('Бұл шағым бойынша есеп жасауға болмайды')
          return
        }
        setIssue(loadedIssue)
        setProfile(loadedProfile)
        setReport(loadedReport)
        setStep(loadedProfile.complete ? 1 : 0)
      })
      .catch(() => active && setFailed('Деректерді жүктеу мүмкін болмады'))
    return () => {
      active = false
    }
  }, [slug, issueId, navigate])

  const editRequisites = () =>
    navigate(`/organization?q=profile&back=${encodeURIComponent(`/organization?q=report&id=${issueId}`)}`)

  if (failed) {
    return (
      <section className={styles.panel}>
        <p className={styles.lead}>{failed}</p>
        <button type="button" className={styles.ghost} onClick={() => navigate('/organization')}>
          Тапсырмаларға қайту
        </button>
      </section>
    )
  }

  if (!issue || !profile) return <div className={styles.loading} aria-busy="true" />

  const reached = !profile.complete ? 0 : report ? 2 : 1

  return (
    <div className={styles.wizard}>
      <div className={styles.wizardHead}>
        <p className={styles.issueTitle}>
          {issue.title}
          {issue.warranty_case && <span className={styles.warrantyChip}>Кепілдік</span>}
        </p>
        <Stepper step={step} reached={reached} onStep={setStep} />
      </div>

      {step === 0 && <RequisitesStep profile={profile} onEdit={editRequisites} onNext={() => setStep(1)} />}
      {step === 1 && (
        <WorkStep
          slug={slug}
          issue={issue}
          report={report}
          onPrepared={setReport}
          onNext={() => setStep(2)}
        />
      )}
      {step === 2 && report && (
        <ConfirmStep
          slug={slug}
          report={report}
          onDone={() => navigate(`/organization?q=resolved&id=${issueId}`)}
        />
      )}
    </div>
  )
}
