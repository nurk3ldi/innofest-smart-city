import { StyleSheet, View, type ViewProps } from 'react-native'
import { colors, radius } from '../theme'

export default function Glass({ style, ...rest }: ViewProps) {
  return <View {...rest} style={[styles.glass, style]} />
}

const styles = StyleSheet.create({
  glass: {
    backgroundColor: colors.glass,
    borderColor: colors.line,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.panel,
    padding: 20,
  },
})
