import { Camera01Icon, Home01Icon, Task01Icon } from '@hugeicons/core-free-icons'
import { Redirect } from 'expo-router'
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs'
import * as Haptics from 'expo-haptics'
import { Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Icon from '../../components/Icon'
import Txt from '../../components/Txt'
import { NotificationsProvider } from '../../notifications'
import { useSession } from '../../session'
import { colors } from '../../theme'

const ITEMS: Record<string, { label: string; icon: typeof Home01Icon }> = {
  home: { label: 'Басты', icon: Home01Icon },
  report: { label: 'Шағым', icon: Camera01Icon },
  my: { label: 'Менің', icon: Task01Icon },
}

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets()
  return (
    <View style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) }]} pointerEvents="box-none">
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const item = ITEMS[route.name]
          if (!item) return null
          const focused = state.index === index
          const center = route.name === 'report'
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={item.label}
              onPress={() => {
                if (focused) return
                Haptics.selectionAsync().catch(() => {})
                navigateToTab(route.key)
              }}
              style={({ pressed }) => [styles.item, pressed && styles.pressed]}
            >
              {center ? (
                <View style={[styles.center, focused && styles.centerActive]}>
                  <Icon icon={item.icon} size={24} color={colors.onButton} />
                </View>
              ) : (
                <>
                  <Icon icon={item.icon} size={22} color={focused ? colors.text : colors.faint} />
                  <Txt size={11} weight="semibold" color={focused ? colors.text : colors.faint}>
                    {item.label}
                  </Txt>
                </>
              )}
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

export default function TabsLayout() {
  const { status } = useSession()
  if (status === 'signedOut') return <Redirect href="/welcome" />

  return (
    <NotificationsProvider>
      <Tabs
        tabBar={(props) => <TabBar {...props} />}
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.page } }}
      >
        <Tabs.Screen name="home" />
        <Tabs.Screen name="report" />
        <Tabs.Screen name="my" />
      </Tabs>
    </NotificationsProvider>
  )
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: {
    width: 280,
    height: 68,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    borderRadius: 26,
    backgroundColor: 'rgba(30,28,30,0.92)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  item: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'center', gap: 3 },
  pressed: { transform: [{ scale: 0.94 }] },
  center: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  centerActive: { backgroundColor: '#fff' },
})
