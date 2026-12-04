import {
  ArrowLeft01Icon,
  AiBrain01Icon,
  Alert02Icon,
  Building03Icon,
  Comment01Icon,
  DashboardSquare01Icon,
  InboxIcon,
  MapsLocation01Icon,
  MessageQuestionIcon,
  SecurityCheckIcon,
  Wrench01Icon,
} from '@hugeicons/core-free-icons'
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { api } from '../api/client'
import type { ModerationSummary } from '../api/types'
import ModeratorQueue from '../components/ModeratorQueue'
import OverviewView from '../components/OverviewView'
import ProfileView from '../components/ProfileView'
import RemarkList from '../components/RemarkList'
import StaffMap from '../components/StaffMap'
import StaffHeader, { HeaderEnd } from '../components/StaffHeader'
import StaffSidebar, { type SidebarItem } from '../components/StaffSidebar'
import { useDarkRoot } from '../hooks/useDarkRoot'
import { useStaff } from '../hooks/useStaff'
import styles from './ModeratorPage.module.css'

type Section = 'new' | 'warranty' | 'flagged' | 'ai_failed' | 'disputed' | 'assigned' | 'in_progress' | 'overview' | 'map' | 'remarks' | 'profile'

const QUEUE: { key: keyof ModerationSummary; label: string; icon: SidebarItem['icon']; accent?: string }[] = [
  { key: 'new', label: 'Жаңа', icon: InboxIcon },
  { key: 'warranty', label: 'Кепілдік', icon: SecurityCheckIcon, accent: '#FF8A3D' },
  { key: 'flagged', label: 'Күмәнді', icon: Alert02Icon, accent: '#FF5C5C' },
  { key: 'ai_failed', label: 'ЖИ талдамаған', icon: AiBrain01Icon },
  { key: 'disputed', label: 'Дауланған', icon: MessageQuestionIcon, accent: '#F5D547' },
]

const TRACKING: { key: keyof ModerationSummary; label: string; icon: SidebarItem['icon'] }[] = [
  { key: 'assigned', label: 'Мекемеде', icon: Building03Icon },
  { key: 'in_progress', label: 'Жұмыста', icon: Wrench01Icon },
]

const LABELS = {
  ...Object.fromEntries([...QUEUE, ...TRACKING].map((item) => [item.key, item.label])),
  overview: 'Шолу',
  map: 'Карта',
  remarks: 'Әкімдік ескертулері',
  profile: 'Профиль',
} as Record<Section, string>

export default function ModeratorPage() {
  useDarkRoot()
  const { me, setMe, logout } = useStaff('moderator')
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [summary, setSummary] = useState<ModerationSummary | null>(null)
  const raw = params.get('q') as Section | null
  const section: Section = raw && raw in LABELS ? raw : 'new'

  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!me) return
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') setTick((value) => value + 1)
    }, 20000)
    return () => window.clearInterval(timer)
  }, [me])

  useEffect(() => {
    if (!me) return
    api.moderationSummary().then(setSummary).catch(() => setSummary(null))
  }, [me, tick])

  if (!me) return <div className={styles.boot} aria-busy="true" />

  const adminBack: SidebarItem[][] =
    me.role === 'admin' ? [[{ key: 'go-admin', label: 'Әкімші панеліне оралу', icon: ArrowLeft01Icon }]] : []

  const groups: SidebarItem[][] = [
    ...adminBack,
    QUEUE.map((item) => ({ ...item, count: summary?.[item.key] })),
    TRACKING.map((item) => ({ ...item, count: undefined })),
    [
      { key: 'overview', label: 'Шолу', icon: DashboardSquare01Icon },
      { key: 'map', label: 'Карта', icon: MapsLocation01Icon },
      { key: 'remarks', label: 'Әкімдік ескертулері', icon: Comment01Icon, count: summary?.remarks, accent: '#FF8A3D' },
    ],
  ]

  const end = (
    <HeaderEnd
      me={me}
      onLogout={logout}
      onProfile={() => setParams({ q: 'profile' })}
      onOpenIssue={(id) =>
        setParams(
          section !== 'profile' && section !== 'overview' && section !== 'map' && section !== 'remarks' && section !== 'new'
            ? { q: section, id: String(id) }
            : { id: String(id) },
        )
      }
    />
  )

  return (
    <div className={styles.page}>
      <StaffSidebar
        groups={groups}
        active={section}
        onSelect={(key) => (key === 'go-admin' ? navigate('/admin') : setParams(key === 'new' ? {} : { q: key }))}
      />
      <main className={styles.main}>
        {section === 'profile' || section === 'overview' || section === 'map' || section === 'remarks' ? (
          <>
            <StaffHeader title={LABELS[section]} end={end} />
            {section === 'profile' && <ProfileView me={me} onLogout={logout} onUpdated={setMe} />}
            {section === 'overview' && <OverviewView />}
            {section === 'map' && (
              <StaffMap
                load={() => api.moderationIssues({ status: ['new', 'assigned', 'in_progress', 'resolved'] })}
                statuses={['new', 'assigned', 'in_progress', 'resolved']}
                initial={['new', 'assigned', 'in_progress']}
                onOpen={(issue) =>
                  setParams(
                    issue.status === 'assigned' || issue.status === 'in_progress'
                      ? { q: issue.status, id: String(issue.id) }
                      : { id: String(issue.id) },
                  )
                }
              />
            )}
            {section === 'remarks' && (
              <RemarkList
                load={() => api.staffRemarks({})}
                initial="open"
                emptyText="Әкімдіктен ескерту жоқ"
                onOpenIssue={(remark) =>
                  setParams(
                    remark.issue_status === 'assigned' || remark.issue_status === 'in_progress'
                      ? { q: remark.issue_status, id: String(remark.issue_id) }
                      : { id: String(remark.issue_id) },
                  )
                }
                answer={(id, text) => api.answerRemark({}, id, text)}
                onChanged={() => setTick((value) => value + 1)}
              />
            )}
          </>
        ) : (
          <ModeratorQueue
            key={section}
            section={section}
            title={LABELS[section]}
            total={summary?.[section]}
            onChanged={() => setTick((value) => value + 1)}
            end={end}
          />
        )}
      </main>
    </div>
  )
}
