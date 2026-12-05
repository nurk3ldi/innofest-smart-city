import { Pressable, StyleSheet, View } from 'react-native'
import { colors, radius } from '../theme'
import Txt from './Txt'

export default function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <View style={styles.root} accessibilityRole="tablist">
      {options.map((option) => {
        const active = option.value === value
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            style={[styles.option, active && styles.active]}
          >
            <Txt size={15} weight="semibold" color={active ? colors.onButton : colors.text}>
              {option.label}
            </Txt>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flexDirection: 'row', gap: 6, padding: 4, borderRadius: 16, backgroundColor: colors.glass },
  option: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  active: { backgroundColor: colors.button },
})
