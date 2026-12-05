import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native'
import Glass from '../components/Glass'
import Screen from '../components/Screen'
import { Empty, Loading } from '../components/States'
import TopNav from '../components/TopNav'
import Txt from '../components/Txt'
import { timeAgo } from '../lib/time'
import { NotificationsProvider, useNotifications } from '../notifications'
import { colors, radius } from '../theme'

export default function NotificationsScreen() {
  return (
    <NotificationsProvider>
      <List />
    </NotificationsProvider>
  )
}

function List() {
  const { items, loaded, refresh, markRead } = useNotifications()
  const [refreshing, setRefreshing] = useState(false)
  const [unreadIds] = useState(() => new Set<number>())

  useEffect(() => {
    if (!loaded) return
    items.forEach((item) => !item.is_read && unreadIds.add(item.id))
    markRead()
  }, [loaded])

  return (
    <Screen
      header={false}
      bottomInset={24}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true)
            await refresh()
            setRefreshing(false)
          }}
          tintColor="#fff"
        />
      }
    >
      <TopNav title="Хабарламалар" />
      <Glass style={styles.panel}>
        {!loaded ? (
          <Loading />
        ) : items.length === 0 ? (
          <Empty title="Хабарлама жоқ" text="Шағымыңыздың күйі өзгергенде осында хабар келеді." />
        ) : (
          items.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              onPress={() => router.push(`/issue/${item.issue_id}`)}
              style={({ pressed }) => [styles.item, pressed && styles.pressed]}
            >
              {unreadIds.has(item.id) && <View style={styles.dot} />}
              <View style={styles.body}>
                <Txt size={14} weight={unreadIds.has(item.id) ? 'semibold' : 'regular'}>
                  {item.message}
                </Txt>
                <Txt size={12} color={colors.faint}>
                  {timeAgo(item.created_at)}
                </Txt>
              </View>
            </Pressable>
          ))
        )}
      </Glass>
    </Screen>
  )
}

const styles = StyleSheet.create({
  panel: { padding: 10, gap: 6 },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 14, borderRadius: radius.card, backgroundColor: colors.glass },
  pressed: { transform: [{ scale: 0.98 }] },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 7, backgroundColor: colors.accent },
  body: { flex: 1, gap: 4 },
})
