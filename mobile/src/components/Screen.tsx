import type { ReactNode } from 'react'
import { ScrollView, StyleSheet, View, type RefreshControlProps } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { space } from '../theme'
import Background from './Background'
import Header from './Header'

interface ScreenProps {
  children: ReactNode
  header?: boolean
  scroll?: boolean
  refreshControl?: React.ReactElement<RefreshControlProps>
  bottomInset?: number
}

export default function Screen({ children, header = true, scroll = true, refreshControl, bottomInset = 110 }: ScreenProps) {
  const insets = useSafeAreaInsets()
  const top = insets.top + 8
  const content = (
    <>
      {header && <Header />}
      {children}
    </>
  )
  return (
    <View style={styles.root}>
      <Background />
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: top, paddingBottom: insets.bottom + bottomInset }]}
          refreshControl={refreshControl}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {content}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill, { paddingTop: top, paddingBottom: insets.bottom + bottomInset }]}>
          {content}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  content: { paddingHorizontal: 10, gap: 10 },
})

export const gutter = space
