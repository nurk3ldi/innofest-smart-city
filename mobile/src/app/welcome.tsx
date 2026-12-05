import { Redirect, router } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Background from '../components/Background'
import Button from '../components/Button'
import Logo from '../components/Logo'
import Txt from '../components/Txt'
import { useSession } from '../session'
import { colors } from '../theme'

const STEPS = [
  ['01', 'Суретке түсіріңіз', 'Фото мен GPS — бір секунд'],
  ['02', 'ЖИ талдайды', 'Түрі, қауіптілігі, жауапты мекеме'],
  ['03', 'Мекеме жөндейді', 'Сіз әр қадамды көріп отырасыз'],
]

export default function Welcome() {
  const insets = useSafeAreaInsets()
  const { status } = useSession()
  if (status === 'signedIn') return <Redirect href="/home" />

  return (
    <View style={[styles.root, { paddingTop: insets.top + 28, paddingBottom: insets.bottom + 20 }]}>
      <Background />
      <View style={styles.brand}>
        <Logo width={40} color="#fff" />
        <Txt size={24} weight="bold">
          Snappo
        </Txt>
      </View>

      <View style={styles.hero}>
        <Txt size={38} weight="bold" style={styles.title}>
          Суретке түсір.{'\n'}Қалғанын <Txt size={38} weight="bold" color={colors.accent} style={styles.title}>ЖИ</Txt> шешеді.
        </Txt>
        <Txt size={16} color={colors.muted} style={styles.lead}>
          Қаладағы мәселені суретке түсіріңіз — ЖИ оны жауапты мекемеге жібереді, жөндеуді тексереді.
        </Txt>
        <View style={styles.steps}>
          {STEPS.map(([n, title, text]) => (
            <View key={n} style={styles.step}>
              <Txt size={13} weight="bold" color={colors.accent}>
                {n}
              </Txt>
              <View style={styles.flex}>
                <Txt size={15} weight="semibold">
                  {title}
                </Txt>
                <Txt size={13} color={colors.muted}>
                  {text}
                </Txt>
              </View>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.actions}>
        <Button label="Тіркелу" onPress={() => router.push('/auth?mode=register')} />
        <Button label="Менде аккаунт бар" variant="secondary" onPress={() => router.push('/auth?mode=login')} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 22 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  hero: { flex: 1, justifyContent: 'center', gap: 18 },
  title: { lineHeight: 44, letterSpacing: -1 },
  lead: { lineHeight: 24 },
  steps: { gap: 10, marginTop: 10 },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 20,
    backgroundColor: colors.glass,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  flex: { flex: 1, gap: 2 },
  actions: { gap: 10 },
})
