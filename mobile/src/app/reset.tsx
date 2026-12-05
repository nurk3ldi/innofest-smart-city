import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { api } from '../api/client'
import Background from '../components/Background'
import Button from '../components/Button'
import Field from '../components/Field'
import Glass from '../components/Glass'
import Logo from '../components/Logo'
import TopNav from '../components/TopNav'
import Txt from '../components/Txt'
import { colors, radius } from '../theme'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Reset() {
  const params = useLocalSearchParams<{ email?: string }>()
  const insets = useSafeAreaInsets()
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email')
  const [email, setEmail] = useState(params.email ?? '')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const emailError = !email.trim() ? 'Email енгізіңіз' : !EMAIL.test(email.trim()) ? 'Email дұрыс емес' : ''
  const codeError = !/^\d{6}$/.test(code) ? 'Хаттағы 6 таңбалы код' : ''
  const passwordError = password.length < 8 ? 'Кемінде 8 таңба' : ''

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды')
    } finally {
      setBusy(false)
    }
  }

  const sendCode = () => {
    setTouched(true)
    if (emailError) return
    run(async () => {
      setInfo((await api.passwordForgot(email.trim())).detail)
      setTouched(false)
      setStep('code')
    })
  }

  const reset = () => {
    setTouched(true)
    if (codeError || passwordError) return
    run(async () => {
      await api.passwordReset(email.trim(), code, password)
      setStep('done')
    })
  }

  return (
    <View style={styles.root}>
      <Background />
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
        >
          <TopNav title="Құпиясөзді қалпына келтіру" />
          <Glass style={styles.card}>
            <View style={styles.brand}>
              <Logo width={40} color="#fff" />
              <Txt size={26} weight="bold">
                Snappo
              </Txt>
            </View>

            {step === 'done' ? (
              <>
                <Txt size={15} center color={colors.muted}>
                  Құпиясөз өзгертілді. Енді жаңа құпиясөзбен кіріңіз.
                </Txt>
                <Button label="Кіру" onPress={() => router.replace('/auth?mode=login')} />
              </>
            ) : step === 'email' ? (
              <>
                <Txt size={14} center color={colors.muted}>
                  Аккаунтыңыздың email-ін енгізіңіз — оған 6 таңбалы код келеді.
                </Txt>
                <Field
                  placeholder="Email"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="username"
                  returnKeyType="send"
                  value={email}
                  onChangeText={(value) => {
                    setEmail(value)
                    setError('')
                  }}
                  onSubmitEditing={sendCode}
                  error={touched ? emailError : ''}
                />
                {error ? <ErrorBox text={error} /> : null}
                <Button label="Код жіберу" onPress={sendCode} loading={busy} />
              </>
            ) : (
              <>
                <Txt size={14} center color={colors.muted}>
                  {info}
                  {'\n'}
                  <Txt size={14} weight="semibold">
                    {email.trim()}
                  </Txt>
                </Txt>
                <Field
                  placeholder="000000"
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  maxLength={6}
                  value={code}
                  onChangeText={(value) => {
                    setCode(value.replace(/\D/g, '').slice(0, 6))
                    setError('')
                  }}
                  style={styles.code}
                  error={touched ? codeError : ''}
                />
                <Field
                  secret
                  placeholder="Жаңа құпиясөз, кемінде 8 таңба"
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value)
                    setError('')
                  }}
                  onSubmitEditing={reset}
                  error={touched ? passwordError : ''}
                />
                {error ? <ErrorBox text={error} /> : null}
                <Button label="Құпиясөзді өзгерту" onPress={reset} loading={busy} />
                <Txt size={14} weight="semibold" center color={colors.muted} style={styles.again} onPress={busy ? undefined : sendCode}>
                  Кодты қайта жіберу
                </Txt>
              </>
            )}
          </Glass>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  )
}

function ErrorBox({ text }: { text: string }) {
  return (
    <View style={styles.error} accessibilityRole="alert">
      <Txt size={14} color={colors.dangerText}>
        {text}
      </Txt>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 10, gap: 20 },
  card: { marginTop: 'auto', marginBottom: 'auto', paddingHorizontal: 20, paddingVertical: 32, gap: 14 },
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 8 },
  code: { textAlign: 'center', fontSize: 24, letterSpacing: 8 },
  error: { padding: 12, borderRadius: radius.control, backgroundColor: colors.dangerSoft },
  again: { paddingVertical: 6 },
})
