import { StyleSheet, View } from 'react-native'
import { colors, radius, STATUS_COLOR } from '../theme'
import Txt from './Txt'

export default function StatusChip({ status, label, dot }: { status: string; label: string; dot?: string }) {
  return (
    <View style={styles.chip}>
      <View style={[styles.dot, { backgroundColor: dot ?? STATUS_COLOR[status] ?? '#fff' }]} />
      <Txt size={12} weight="semibold">
        {label}
      </Txt>
    </View>
  )
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    height: 26,
    paddingHorizontal: 9,
    borderRadius: radius.chip,
    backgroundColor: colors.chip,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
})
