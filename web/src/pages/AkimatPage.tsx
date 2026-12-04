import {
  ArrowLeft01Icon,
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Comment01Icon,
  DashboardSquare01Icon,
  InboxIcon,
  MapsLocation01Icon,
  MessageQuestionIcon,
} from '@hugeicons/core-free-icons'
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { api } from '../api/client'
import type { AkimatIssueQuery, AkimatSummary, Meta } from '../api/types'
import AkimatOverview, { type AkimatTarget } from '../components/AkimatOverview'
import AkimatPanel from '../components/AkimatPanel'
import ModeratorQueue from '../components/ModeratorQueue'
import ProfileView from '../components/ProfileView'
import RemarkList from '../components/RemarkList'
import StaffMap from '../components/StaffMap'
import StaffHeader, { HeaderEnd } from '../components/StaffHeader'
import StaffSidebar, { type SidebarItem } from '../components/StaffSidebar'
import { useDarkRoot } from '../hooks/useDarkRoot'
import { useStaff } from '../hooks/useStaff'
import styles from './ModeratorPage.module.css'

type IssueSection = 'all' | 'overdue' | 'disputed' | 'rejected' | 'resolved'
type Section = 'overview' | 'map' | IssueSection | 'remarks' | 'profile'

const REVIEW: { key: IssueSection; label: string; icon: SidebarItem['icon']; accent?: string }[] = [
  { key: 'all', label: 'Барлық шағымдар', icon: InboxIcon },
  { key: 'overdue', label: 'Мерзімі өткен', icon: Clock01Icon, accent: '#FF8A3D' },
  { key: 'disputed', label: 'Тұрғын дауласқан', icon: MessageQuestionIcon, accent: '#F5D547' },
  { key: 'rejected', label: 'Қабылданбаған', icon: CancelCircleIcon },
  { key: 'resolved', label: 'Шешілген', icon: CheckmarkCircle02Icon },
]

const QUERIES: Record<IssueSection, AkimatIssueQuery> = {
  all: {},
  overdue: { overdue: true },
  disputed: { disputed: true },
  rejected: { status: ['rejected'] },
  resolved: { status: ['resolved'] },
}

const EMPTY: Record<IssueSection, string> = {
  all: 'Шағым жоқ',
  overdue: 'Мерзімі өткен шағым жоқ',
  disputed: 'Тұрғын дауласқан шағым жоқ',
  rejected: 'Қабылданбаған шағым жоқ',
  resolved: 'Шешілген шағым жоқ',
}

const LABELS = {
  overview: 'Шолу',
  map: 'Карта',
  ...Object.fromEntries(REVIEW.map((item) => [item.key, item.label])),
  remarks: 'Ескертулер',
  profile: 'Профиль',
} as Record<Section, string>

const isIssueSection = (section: Section): section is IssueSection => section in QUERIES

export default function AkimatPage() {
  useDarkRoot()
  const { me, setMe, logout } = useStaff('akimat')
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [summary, setSummary] = useState<AkimatSummary | null>(null)
  const [meta, setMeta] = useState<Meta | null>(null)
  const [tick, setTick] = useState(0)
  const raw = params.get('q') as Section | null
  const section: Section = raw && raw in LABELS ? raw : 'overview'
  const organization = section === 'all' ? params.get('org') ?? '' : ''

  useEffect(() => {
    if (!me) return
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') setTick((value) => value + 1)
    }, 20000)
    return () => window.clearInterval(timer)
  }, [me])

  useEffect(() => {
    if (!me) return
    api.akimatSummary().then(setSummary).catch(() => setSummary(null))
  }, [me, tick])

  useEffect(() => {
    if (!me) return
    api.meta().then(setMeta).catch(() => setMeta(null))
  }, [me])

  if (!me) return <div className={styles.boot} aria-busy="true" />

  const counts: Partial<Record<Section, number | undefined>> = {
    overdue: summary?.overdue,
    disputed: summary?.disputed,
    remarks: summary?.answered_remarks,
  }

  const adminBack: SidebarItem[][] =
    me.role === 'admin' ? [[{ key: 'go-admin', label: 'Әкімші панеліне оралу', icon: ArrowLeft01Icon }]] : []

  const groups: SidebarItem[][] = [
    ...adminBack,
    [
      { key: 'overview', label: 'Шолу', icon: DashboardSquare01Icon },
      { key: 'map', label: 'Карта', icon: MapsLocation01Icon },
    ],
    REVIEW.map((item) => ({ ...item, count: counts[item.key] })),
    [{ key: 'remarks', label: 'Ескертулер', icon: Comment01Icon, count: counts.remarks, accent: '#C6F135' }],
  ]

  const openIssue = (id: number) => setParams({ q: 'all', id: String(id) })

  const end = <HeaderEnd me={me} onLogout={logout} onProfile={() => setParams({ q: 'profile' })} onOpenIssue={openIssue} />

  const organizationName = meta?.organizations.find((item) => item.slug === organization)?.name

  return (
    <div className={styles.page}>
      <StaffSidebar
        groups={groups}
        active={section}
        onSelect={(key) => (key === 'go-admin' ? navigate('/admin') : setParams(key === 'overview' ? {} : { q: key }))}
      />
      <main className={styles.main}>
        {isIssueSection(section) ? (
          <ModeratorQueue
            key={`${section}-${organization}`}
            section={section}
            title={organizationName ?? LABELS[section]}
            total={undefined}
            empty={EMPTY[section]}
            load={() => api.akimatIssues({ ...QUERIES[section], organization: organization || undefined })}
            action={(issue) => <AkimatPanel key={issue.id} issue={issue} onChanged={() => setTick((value) => value + 1)} />}
            onChanged={() => setTick((value) => value + 1)}
            end={end}
          />
        ) : (
          <>
            <StaffHeader title={LABELS[section]} end={end} />
            {section === 'overview' && (
              <AkimatOverview
                onOpen={(target: AkimatTarget) => setParams({ q: target })}
                onOpenOrganization={(slug) => setParams({ q: 'all', org: slug })}
              />
            )}
            {section === 'map' && (
              <StaffMap
                load={() => api.akimatIssues({})}
                statuses={['new', 'assigned', 'in_progress', 'resolved', 'rejected']}
                initial={['new', 'assigned', 'in_progress']}
                onOpen={(issue) => openIssue(issue.id)}
              />
            )}
            {section === 'remarks' && (
              <RemarkList
                load={() => api.akimatRemarks()}
                initial="answered"
                emptyText="Әзірге ескерту жазылмаған. Шағымды ашып, «Әкімдік ескертуі» арқылы жазыңыз."
                onOpenIssue={(remark) => openIssue(remark.issue_id)}
                close={(id) => api.closeRemark(id)}
                onChanged={() => setTick((value) => value + 1)}
              />
            )}
            {section === 'profile' && <ProfileView me={me} onLogout={logout} onUpdated={setMe} />}
          </>
        )}
      </main>
    </div>
  )
}
