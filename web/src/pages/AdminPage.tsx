import {
  Activity01Icon,
  Analytics01Icon,
  Building03Icon,
  DatabaseRestoreIcon,
  ShieldUserIcon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons'
import { useNavigate, useSearchParams } from 'react-router'
import AdminAudit from '../components/AdminAudit'
import AdminDemo from '../components/AdminDemo'
import AdminOrganizations from '../components/AdminOrganizations'
import AdminUsers from '../components/AdminUsers'
import ProfileView from '../components/ProfileView'
import StaffHeader, { HeaderEnd } from '../components/StaffHeader'
import StaffSidebar, { type SidebarItem } from '../components/StaffSidebar'
import { useDarkRoot } from '../hooks/useDarkRoot'
import { useStaff } from '../hooks/useStaff'
import styles from './ModeratorPage.module.css'
import adminStyles from '../components/Admin.module.css'

type Section = 'users' | 'organizations' | 'audit' | 'demo' | 'profile'

const LABELS: Record<Section, string> = {
  users: 'Қызметкерлер',
  organizations: 'Мекемелер',
  audit: 'Жүйе журналы',
  demo: 'Демо деректер',
  profile: 'Профиль',
}

const PANELS: Record<string, string> = {
  'go-moderator': '/moderator',
  'go-akimat': '/akimat',
}

export default function AdminPage() {
  useDarkRoot()
  const { me, setMe, logout } = useStaff('admin')
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const raw = params.get('q') as Section | null
  const section: Section = raw && raw in LABELS ? raw : 'users'

  if (!me) return <div className={styles.boot} aria-busy="true" />

  const groups: SidebarItem[][] = [
    [
      { key: 'users', label: LABELS.users, icon: UserGroupIcon },
      { key: 'organizations', label: LABELS.organizations, icon: Building03Icon },
      { key: 'audit', label: LABELS.audit, icon: Activity01Icon },
      { key: 'demo', label: LABELS.demo, icon: DatabaseRestoreIcon },
    ],
    [
      { key: 'go-moderator', label: 'Бақылаушы панелі', icon: ShieldUserIcon },
      { key: 'go-akimat', label: 'Әкімдік панелі', icon: Analytics01Icon },
    ],
  ]

  return (
    <div className={styles.page}>
      <StaffSidebar
        groups={groups}
        active={section}
        onSelect={(key) => {
          if (PANELS[key]) navigate(PANELS[key])
          else setParams(key === 'users' ? {} : { q: key })
        }}
      />
      <main className={styles.main}>
        <StaffHeader
          title={LABELS[section]}
          end={
            <HeaderEnd
              me={me}
              onLogout={logout}
              onProfile={() => setParams({ q: 'profile' })}
              onOpenIssue={(id) => navigate(`/akimat?q=all&id=${id}`)}
            />
          }
        />
        {me.is_demo && section !== 'profile' && (
          <p className={adminStyles.demoNote} role="status">
            Демо әкімші: барлығын көруге болады, бірақ өзгерту тек нақты әкімші аккаунтымен мүмкін.
          </p>
        )}
        {section === 'users' && <AdminUsers meId={me.id} />}
        {section === 'organizations' && <AdminOrganizations />}
        {section === 'audit' && <AdminAudit />}
        {section === 'demo' && <AdminDemo />}
        {section === 'profile' && <ProfileView me={me} onLogout={logout} onUpdated={setMe} />}
      </main>
    </div>
  )
}
