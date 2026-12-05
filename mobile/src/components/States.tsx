import { Alert02Icon } from '@hugeicons/core-free-icons'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { colors } from '../theme'
import Button from './Button'
import Icon from './Icon'
import Txt from './Txt'

export function Loading({ label = 'Жүктелуде…' }: { label?: string }) {
  return (
    <View style={styles.box}>
      <ActivityIndicator color="#fff" />
      <Txt size={14} color={colors.muted}>
        {label}
      </Txt>
    </View>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.box}>
      <Icon icon={Alert02Icon} size={26} color={colors.dangerText} />
      <Txt size={15} center color={colors.muted}>
        {message}
      </Txt>
      {onRetry && <Button small variant="secondary" label="Қайталау" onPress={onRetry} />}
    </View>
  )
}

export function Empty({ title, text, action }: { title: string; text?: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View style={styles.box}>
      <Txt size={17} weight="semibold" center>
        {title}
      </Txt>
      {text && (
        <Txt size={14} center color={colors.muted}>
          {text}
        </Txt>
      )}
      {action && <Button small label={action.label} onPress={action.onPress} style={styles.action} />}
    </View>
  )
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 40, paddingHorizontal: 16 },
  action: { marginTop: 4, alignSelf: 'center' },
})
