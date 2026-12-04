import {
  CheckmarkCircle02Icon,
  DocumentValidationIcon,
  InboxIcon,
  LicenseDraftIcon,
  Wrench01Icon,
} from '@hugeicons/core-free-icons'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { api } from '../api/client'
import type { Issue } from '../api/types'
import ProfileView from '../components/ProfileView'
import StaffSidebar, { type SidebarItem } from '../components/StaffSidebar'
import { useDarkRoot } from '../hooks/useDarkRoot'
import { useStaff } from '../hooks/useStaff'
import styles from './ModeratorPage.module.css'

type WorkSection = 'assigned' | 'in_progress' | 'resolved'
type Section = WorkSection | 'reports' | 'requisites' | 'profile'

const WORK: { key: WorkSection; label: string; icon: SidebarItem['icon']; accent?: string }[] = [
  { key: 'assigned', label: 'Жаңа тапсырмалар', icon: InboxIcon },
  { key: 'in_progress', label: 'Жұмыста', icon: Wrench01Icon, accent: '#FF9F43' },
  { key: 'resolved', label: 'Шешілді', icon: CheckmarkCircle02Icon },
]

const PAPERS: { key: Section; label: string; icon: SidebarItem['icon'] }[] = [
  { key: 'reports', label: 'Жөндеу есептері', icon: DocumentValidationIcon },
  { key: 'requisites', label: 'Деректемелер', icon: LicenseDraftIcon },
]

const LABELS = {
  ...Object.fromEntries([...WORK, ...PAPERS].map((item) => [item.key, item.label])),
  profile: 'Профиль',
} as Record<Section, string>

export default function OrganizationPage() {
  useDarkRoot()
  const { me, logout } = useStaff('organization')
  const [params, setParams] = useSearchParams()
  const [issues, setIssues] = useState<Issue[] | null>(null)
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
  }, [slug, tick])

  if (!me) return <div className={styles.boot} aria-busy="true" />

  const count = (status: WorkSection) => issues?.filter((issue) => issue.status === status).length

  const groups: SidebarItem[][] = [
    WORK.map((item) => ({ ...item, count: item.key === 'resolved' ? undefined : count(item.key) })),
    PAPERS.map((item) => ({ ...item })),
  ]

  const total = section === 'assigned' || section === 'in_progress' || section === 'resolved' ? count(section) : undefined

  return (
    <div className={styles.page}>
      <StaffSidebar
        groups={groups}
        active={section}
        onSelect={(key) => setParams(key === 'assigned' ? {} : { q: key })}
        userName={me.full_name || me.email}
        onLogout={logout}
        onProfile={() => setParams({ q: 'profile' })}
      />
      <main className={styles.main}>
        <header className={styles.head}>
          <h1 className={styles.title}>{LABELS[section]}</h1>
          {total !== undefined && <span className={styles.total}><span className="num">{total}</span></span>}
        </header>
        {section === 'profile' && <ProfileView me={me} onLogout={logout} />}
      </main>
    </div>
  )
}
