import { ArrowLeft01Icon } from '@hugeicons/core-free-icons'
import { router } from 'expo-router'
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { colors, radius } from '../theme'
import Icon from './Icon'
import Txt from './Txt'

export default function TopNav({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Артқа"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
        style={({ pressed }) => [styles.back, pressed && styles.pressed]}
      >
        <Icon icon={ArrowLeft01Icon} strokeWidth={2} color={colors.onButton} />
      </Pressable>
      <Txt size={17} weight="bold" numberOfLines={1} style={styles.title}>
        {title}
      </Txt>
      <View style={styles.right}>{right}</View>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: { height: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4 },
  back: {
    width: 44,
    height: 44,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  pressed: { transform: [{ scale: 0.94 }] },
  title: { flex: 1 },
  right: { minWidth: 44, alignItems: 'flex-end' },
})
