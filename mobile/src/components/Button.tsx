import * as Haptics from 'expo-haptics'
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import type { IconSvgElement } from '@hugeicons/react-native'
import { colors, radius } from '../theme'
import Icon from './Icon'
import Txt from './Txt'

interface ButtonProps {
  label: string
  onPress: () => void
  variant?: 'primary' | 'secondary' | 'danger'
  icon?: IconSvgElement
  loading?: boolean
  disabled?: boolean
  small?: boolean
  style?: StyleProp<ViewStyle>
}

export default function Button({ label, onPress, variant = 'primary', icon, loading, disabled, small, style }: ButtonProps) {
  const primary = variant === 'primary'
  const tint = primary ? colors.onButton : variant === 'danger' ? colors.dangerText : colors.text
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {})
        onPress()
      }}
      style={({ pressed }) => [
        styles.base,
        small && styles.small,
        primary ? styles.primary : variant === 'danger' ? styles.danger : styles.secondary,
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={tint} />
      ) : (
        <View style={styles.row}>
          {icon && <Icon icon={icon} size={small ? 18 : 20} color={tint} />}
          <Txt size={small ? 14 : 16} weight="semibold" color={tint}>
            {label}
          </Txt>
        </View>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    height: 52,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  small: { height: 44 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  primary: {
    backgroundColor: colors.button,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  secondary: { backgroundColor: colors.glassStrong, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  danger: { backgroundColor: colors.dangerSoft },
  disabled: { opacity: 0.5 },
  pressed: { transform: [{ scale: 0.97 }] },
})
