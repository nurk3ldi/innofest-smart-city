import {
  CheckmarkCircle02Icon,
  Comment01Icon,
  DocumentValidationIcon,
  InboxIcon,
  LicenseDraftIcon,
  MapsLocation01Icon,
  Wrench01Icon,
} from '@hugeicons/core-free-icons'
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { api } from '../api/client'
import type { Issue } from '../api/types'
import ModeratorQueue from '../components/ModeratorQueue'
import OrganizationAction from '../components/OrganizationAction'
import ProfileView from '../components/ProfileView'
import RemarkList from '../components/RemarkList'
import StaffMap from '../components/StaffMap'
import ReportsList from '../components/ReportsList'
import ReportWizard from '../components/ReportWizard'
import RequisitesForm from '../components/RequisitesForm'
import flow from '../components/ReportFlow.module.css'
import StaffHeader, { HeaderEnd } from '../components/StaffHeader'
import StaffSidebar, { type SidebarItem } from '../components/StaffSidebar'
import { useDarkRoot } from '../hooks/useDarkRoot'
import { useStaff } from '../hooks/useStaff'
import styles from './ModeratorPage.module.css'

type WorkSection = 'assigned' | 'in_progress' | 'resolved'
type Section = WorkSection | 'map' | 'reports' | 'requisites' | 'remarks' | 'profile' | 'report'

const WORK: { key: WorkSection; label: string; icon: SidebarItem['icon']; accent?: string }[] = [
  { key: 'assigned', label: 'Жаңа тапсырмалар', icon: InboxIcon },
  { key: 'in_progress', label: 'Жұмыста', icon: Wrench01Icon, accent: '#FF9F43' },
  { key: 'resolved', label: 'Шешілді', icon: CheckmarkCircle02Icon },
]

const PAPERS: { key: Section; label: string; icon: SidebarItem['icon'] }[] = [
  { key: 'reports', label: 'Жөндеу есептері', icon: DocumentValidationIcon },
  { key: 'requisites', label: 'Деректемелер', icon: LicenseDraftIcon },
]

const EMPTY: Record<WorkSection, string> = {
  assigned: 'Жаңа тапсырма жоқ',
  in_progress: 'Жұмыстағы шағым жоқ',
  resolved: 'Әзірге шешілген шағым жоқ',
}

const LABELS = {
  ...Object.fromEntries([...WORK, ...PAPERS].map((item) => [item.key, item.label])),
  map: 'Карта',
  remarks: 'Әкімдік ескертулері',
  profile: 'Профиль',
  report: 'Есеп жасау',
} as Record<Section, string>

export default function OrganizationPage() {
  useDarkRoot()
  const { me, setMe, logout } = useStaff('organization')
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const back = params.get('back')
  const wizardId = Number(params.get('id')) || 0
  const [issues, setIssues] = useState<Issue[] | null>(null)
  const [remarkCount, setRemarkCount] = useState<number | undefined>(undefined)
  const [tick, setTick] = useState(0)
  const raw = params.get('q') as Section | null
  const section: Section = raw && raw in LABELS ? raw : 'assigned'
  const slug = me?.organization?.slug

  useEffect(() => {
    if (!slug) return
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') setTick((value) => value + 1)
    }, 20000)
    return () => window.clearInterval(timer)
  }, [slug])

  useEffect(() => {
    if (!slug) return
    api.organizationIssues(slug).then(setIssues).catch(() => undefined)
    api
      .staffRemarks({ organization: slug }, 'open')
      .then((items) => setRemarkCount(items.length))
      .catch(() => undefined)
  }, [slug, tick])

  if (!me) return <div className={styles.boot} aria-busy="true" />

  const count = (status: WorkSection) => issues?.filter((issue) => issue.status === status).length

  const groups: SidebarItem[][] = [
    [
      ...WORK.map((item) => ({ ...item, count: item.key === 'resolved' ? undefined : count(item.key) })),
      { key: 'map', label: 'Карта', icon: MapsLocation01Icon },
    ],
    [
      ...PAPERS.map((item) => ({ ...item })),
      { key: 'remarks', label: 'Әкімдік ескертулері', icon: Comment01Icon, count: remarkCount, accent: '#FF8A3D' },
    ],
  ]

  const total = section === 'assigned' || section === 'in_progress' || section === 'resolved' ? count(section) : undefined

  const end = (
    <HeaderEnd
      me={me}
      onLogout={logout}
      onProfile={() => setParams({ q: 'profile' })}
      onOpenIssue={(id) =>
        setParams(section === 'in_progress' || section === 'resolved' ? { q: section, id: String(id) } : { id: String(id) })
      }
    />
  )

  return (
    <div className={styles.page}>
      <StaffSidebar
        groups={groups}
        active={section === 'report' ? 'in_progress' : section}
        onSelect={(key) => setParams(key === 'assigned' ? {} : { q: key })}
      />
      <main className={styles.main}>
        {section === 'assigned' || section === 'in_progress' || section === 'resolved' ? (
          slug ? (
            <ModeratorQueue
              key={section}
              section={section}
              title={LABELS[section]}
              total={total}
              empty={EMPTY[section]}
              disputeNote="Тұрғын жұмыс сапасыз деп қайта ашты. Жұмысты қайта тексеріңіз."
              load={() => api.organizationIssues(slug).then((items) => items.filter((item) => item.status === section))}
              action={(issue, onDone) => <OrganizationAction key={issue.id} slug={slug} issue={issue} onDone={onDone} />}
              onChanged={() => setTick((value) => value + 1)}
              end={end}
            />
          ) : null
        ) : (
          <>
            <StaffHeader
              title={LABELS[section]}
              end={end}
              onBack={
                section === 'report'
                  ? () => {
                      const status = issues?.find((issue) => issue.id === wizardId)?.status
                      setParams({ q: status === 'assigned' ? 'assigned' : status === 'resolved' ? 'resolved' : 'in_progress', id: String(wizardId) })
                    }
                  : undefined
              }
            />
            {section === 'profile' && (
              <div className={flow.stack}>
                {!back && <ProfileView me={me} onLogout={logout} onUpdated={setMe} />}
                {slug && (
                  <RequisitesForm
                    slug={slug}
                    onSaved={(profile) => {
                      if (back?.startsWith('/organization') && profile.complete) navigate(back)
                    }}
                  />
                )}
              </div>
            )}
            {section === 'requisites' && slug && <RequisitesForm slug={slug} />}
            {section === 'map' && slug && (
              <StaffMap
                load={() => api.organizationIssues(slug)}
                statuses={['assigned', 'in_progress', 'resolved']}
                initial={['assigned', 'in_progress']}
                showOrganization={false}
                onOpen={(issue) =>
                  setParams(issue.status === 'assigned' ? { id: String(issue.id) } : { q: issue.status, id: String(issue.id) })
                }
              />
            )}
            {section === 'remarks' && slug && (
              <RemarkList
                load={() => api.staffRemarks({ organization: slug })}
                initial="open"
                emptyText="Әкімдіктен ескерту жоқ"
                onOpenIssue={(remark) =>
                  setParams(
                    remark.issue_status === 'in_progress' || remark.issue_status === 'resolved'
                      ? { q: remark.issue_status, id: String(remark.issue_id) }
                      : { id: String(remark.issue_id) },
                  )
                }
                answer={(id, text) => api.answerRemark({ organization: slug }, id, text)}
                onChanged={() => setTick((value) => value + 1)}
              />
            )}
            {section === 'reports' && slug && (
              <ReportsList slug={slug} onOpen={(id) => setParams({ q: 'resolved', id: String(id) })} />
            )}
            {section === 'report' && slug && wizardId > 0 && <ReportWizard key={wizardId} slug={slug} issueId={wizardId} />}
          </>
        )}
      </main>
    </div>
  )
}
