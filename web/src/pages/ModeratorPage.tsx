import {
  AiBrain01Icon,
  Alert02Icon,
  Building03Icon,
  DashboardSquare01Icon,
  InboxIcon,
  MessageQuestionIcon,
  SecurityCheckIcon,
  Wrench01Icon,
} from '@hugeicons/core-free-icons'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { api } from '../api/client'
import type { ModerationSummary } from '../api/types'
import ModeratorQueue from '../components/ModeratorQueue'
import OverviewView from '../components/OverviewView'
import ProfileView from '../components/ProfileView'
import StaffSidebar, { type SidebarItem } from '../components/StaffSidebar'
import { useDarkRoot } from '../hooks/useDarkRoot'
import { useStaff } from '../hooks/useStaff'
import styles from './ModeratorPage.module.css'

type Section = 'new' | 'warranty' | 'flagged' | 'ai_failed' | 'disputed' | 'assigned' | 'in_progress' | 'overview' | 'profile'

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
  profile: 'Профиль',
} as Record<Section, string>

export default function ModeratorPage() {
  useDarkRoot()
  const { me, logout } = useStaff('moderator')
  const [params, setParams] = useSearchParams()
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

  const groups: SidebarItem[][] = [
    QUEUE.map((item) => ({ ...item, count: summary?.[item.key] })),
    TRACKING.map((item) => ({ ...item, count: undefined })),
    [{ key: 'overview', label: 'Шолу', icon: DashboardSquare01Icon }],
  ]

  return (
    <div className={styles.page}>
      <StaffSidebar
        groups={groups}
        active={section}
        onSelect={(key) => setParams(key === 'new' ? {} : { q: key })}
        userName={me.full_name || me.email}
        onLogout={logout}
        onProfile={() => setParams({ q: 'profile' })}
      />
      <main className={styles.main}>
        {section === 'profile' || section === 'overview' ? (
          <>
            <header className={styles.head}>
              <h1 className={styles.title}>{LABELS[section]}</h1>
            </header>
            {section === 'profile' ? <ProfileView me={me} onLogout={logout} /> : <OverviewView />}
          </>
        ) : (
          <ModeratorQueue
            key={section}
            section={section}
            title={LABELS[section]}
            total={summary?.[section]}
            onChanged={() => setTick((value) => value + 1)}
          />
        )}
      </main>
    </div>
  )
}
