import { Logout03Icon } from '@hugeicons/core-free-icons'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Alert, StyleSheet, View } from 'react-native'
import { api } from '../api/client'
import Button from '../components/Button'
import Glass from '../components/Glass'
import Screen from '../components/Screen'
import TopNav from '../components/TopNav'
import Txt from '../components/Txt'
import { API_URL } from '../config'
import { useSession } from '../session'
import { colors } from '../theme'

export default function Profile() {
  const { user, reporterId, signOut } = useSession()
  const [counts, setCounts] = useState<{ total: number; resolved: number } | null>(null)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    if (!reporterId) return
    api
      .myIssues(reporterId)
      .then((list) => setCounts({ total: list.length, resolved: list.filter((item) => item.status === 'resolved').length }))
      .catch(() => setCounts(null))
  }, [reporterId])

  const initials = (user?.full_name ?? '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')

  const confirmSignOut = () =>
    Alert.alert('Шығу', 'Аккаунттан шығасыз ба? Шағымдарыңыз аккаунтта сақталады.', [
      { text: 'Болдырмау', style: 'cancel' },
      {
        text: 'Шығу',
        style: 'destructive',
        onPress: async () => {
          setLeaving(true)
          await signOut()
          router.replace('/welcome')
        },
      },
    ])

  return (
    <Screen header={false} bottomInset={24}>
      <TopNav title="Профиль" />
      <Glass style={styles.card}>
        <View style={styles.avatar}>
          <Txt size={26} weight="bold" color={colors.onButton}>
            {initials}
          </Txt>
        </View>
        <Txt size={22} weight="bold" center>
          {user?.full_name}
        </Txt>
        <Txt size={14} color={colors.muted} center>
          {user?.email}
        </Txt>
        <View style={styles.stats}>
          <View style={styles.stat}>
            <Txt size={24} weight="bold">
              {counts?.total ?? '—'}
            </Txt>
            <Txt size={12} color={colors.faint}>
              шағым
            </Txt>
          </View>
          <View style={styles.stat}>
            <Txt size={24} weight="bold">
              {counts?.resolved ?? '—'}
            </Txt>
            <Txt size={12} color={colors.faint}>
              шешілді
            </Txt>
          </View>
        </View>
      </Glass>
      <Button label="Шығу" icon={Logout03Icon} variant="danger" loading={leaving} onPress={confirmSignOut} />
      <Txt size={12} color={colors.faint} center style={styles.server}>
        Snappo · {API_URL.replace(/^https?:\/\//, '')}
      </Txt>
    </Screen>
  )
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: 6, paddingVertical: 28 },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  stats: { flexDirection: 'row', gap: 8, alignSelf: 'stretch', marginTop: 16 },
  stat: { flex: 1, alignItems: 'center', padding: 14, borderRadius: 18, backgroundColor: colors.glass },
  server: { marginTop: 8 },
})
