import { Mail01Icon, UserIcon } from '@hugeicons/core-free-icons'
import { router } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { useNotifications } from '../notifications'
import { colors, radius } from '../theme'
import Icon from './Icon'
import Logo from './Logo'
import Txt from './Txt'

export default function Header() {
  const { unread } = useNotifications()
  return (
    <View style={styles.bar}>
      <View style={styles.brand}>
        <Logo />
        <Txt size={18} weight="bold" color={colors.onButton}>
          Snappo
        </Txt>
      </View>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Хабарламалар"
          onPress={() => router.push('/notifications')}
          style={({ pressed }) => [styles.round, pressed && styles.pressed]}
        >
          <Icon icon={Mail01Icon} color={colors.onButton} />
          {unread > 0 && (
            <View style={styles.badge}>
              <Txt size={10} weight="bold" color="#fff">
                {unread > 9 ? '9+' : unread}
              </Txt>
            </View>
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Профиль"
          onPress={() => router.push('/profile')}
          style={({ pressed }) => [styles.round, styles.avatar, pressed && styles.pressed]}
        >
          <Icon icon={UserIcon} color={colors.onButton} />
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 18,
    paddingRight: 10,
    borderRadius: radius.header,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  actions: { flexDirection: 'row', gap: 6 },
  round: { width: 40, height: 40, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
  avatar: { backgroundColor: '#ECECEA' },
  pressed: { transform: [{ scale: 0.94 }] },
  badge: {
    position: 'absolute',
    top: 2,
    right: 1,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: '#fff',
  },
})
