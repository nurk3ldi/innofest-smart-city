import { ArrowLeft01Icon } from '@hugeicons/core-free-icons'
import { router, useLocalSearchParams } from 'expo-router'
import { useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, type TextInputInstance } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { api } from '../api/client'
import Background from '../components/Background'
import Button from '../components/Button'
import Field from '../components/Field'
import Glass from '../components/Glass'
import Icon from '../components/Icon'
import Logo from '../components/Logo'
import Segmented from '../components/Segmented'
import Txt from '../components/Txt'
import { getReporterId } from '../reporter'
import { useSession } from '../session'
import { colors, radius } from '../theme'

type Mode = 'login' | 'register'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Auth() {
  const params = useLocalSearchParams<{ mode?: string }>()
  const insets = useSafeAreaInsets()
  const { signIn } = useSession()
  const [mode, setMode] = useState<Mode>(params.mode === 'login' ? 'login' : 'register')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const emailRef = useRef<TextInputInstance>(null)
  const passwordRef = useRef<TextInputInstance>(null)

  const nameError = mode === 'register' && name.trim().length < 2 ? 'Атыңызды жазыңыз' : ''
  const emailError = !email.trim() ? 'Email енгізіңіз' : !EMAIL.test(email.trim()) ? 'Email дұрыс емес, мысалы: name@mail.kz' : ''
  const passwordError = !password
    ? 'Құпиясөзді енгізіңіз'
    : mode === 'register' && password.length < 8
      ? 'Кемінде 8 таңба'
      : ''

  const submit = async () => {
    setTouched(true)
    if (nameError || emailError || passwordError) return
    setBusy(true)
    setError('')
    try {
      const reporterId = await getReporterId()
      const result =
        mode === 'register'
          ? await api.register({ full_name: name.trim(), email: email.trim(), password, reporter_id: reporterId })
          : await api.login({ email: email.trim(), password, reporter_id: reporterId })
      await signIn(result)
      router.replace('/home')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды')
      setBusy(false)
    }
  }

  return (
    <View style={styles.root}>
      <Background />
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Артқа"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          >
            <Icon icon={ArrowLeft01Icon} strokeWidth={2} />
            <Txt size={14} weight="semibold">
              Артқа
            </Txt>
          </Pressable>

          <Glass style={styles.card}>
            <View style={styles.brand}>
              <Logo width={40} color="#fff" />
              <Txt size={26} weight="bold">
                Snappo
              </Txt>
            </View>
            <Segmented
              value={mode}
              onChange={(next) => {
                setMode(next)
                setTouched(false)
                setError('')
              }}
              options={[
                { value: 'login', label: 'Кіру' },
                { value: 'register', label: 'Тіркелу' },
              ]}
            />
            <Txt size={14} center color={colors.muted} style={styles.note}>
              {mode === 'register'
                ? 'Шағымдарыңыз аккаунтқа сақталады — кез келген құрылғыдан көресіз.'
                : 'Қош келдіңіз! Email мен құпиясөзді енгізіңіз.'}
            </Txt>
            <View style={styles.form}>
              {mode === 'register' && (
                <Field
                  placeholder="Аты-жөніңіз"
                  autoComplete="name"
                  textContentType="name"
                  returnKeyType="next"
                  value={name}
                  onChangeText={(value) => {
                    setName(value)
                    setError('')
                  }}
                  onSubmitEditing={() => emailRef.current?.focus()}
                  error={touched ? nameError : ''}
                />
              )}
              <Field
                ref={emailRef}
                placeholder="Email"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType={mode === 'register' ? 'emailAddress' : 'username'}
                returnKeyType="next"
                value={email}
                onChangeText={(value) => {
                  setEmail(value)
                  setError('')
                }}
                onSubmitEditing={() => passwordRef.current?.focus()}
                error={touched ? emailError : ''}
              />
              <Field
                ref={passwordRef}
                secret
                placeholder={mode === 'register' ? 'Құпиясөз, кемінде 8 таңба' : 'Құпиясөз'}
                autoCapitalize="none"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                textContentType={mode === 'register' ? 'newPassword' : 'password'}
                returnKeyType="done"
                value={password}
                onChangeText={(value) => {
                  setPassword(value)
                  setError('')
                }}
                onSubmitEditing={submit}
                error={touched ? passwordError : ''}
              />
              {error ? (
                <View style={styles.error} accessibilityRole="alert">
                  <Txt size={14} color={colors.dangerText}>
                    {error}
                  </Txt>
                </View>
              ) : null}
              <Button label={mode === 'register' ? 'Тіркелу' : 'Кіру'} onPress={submit} loading={busy} style={styles.submit} />
              {mode === 'login' && (
                <Txt
                  size={14}
                  weight="semibold"
                  center
                  color={colors.muted}
                  style={styles.forgot}
                  onPress={() => router.push(`/reset?email=${encodeURIComponent(email.trim())}`)}
                >
                  Құпиясөзді ұмыттыңыз ба?
                </Txt>
              )}
            </View>
          </Glass>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 16, gap: 20 },
  back: {
    alignSelf: 'flex-start',
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 12,
    paddingRight: 18,
    borderRadius: radius.control,
    backgroundColor: colors.glassStrong,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  pressed: { transform: [{ scale: 0.96 }] },
  card: { marginTop: 'auto', marginBottom: 'auto', paddingHorizontal: 20, paddingVertical: 32, gap: 0 },
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 24 },
  note: { marginTop: 16, marginBottom: 18, paddingHorizontal: 4 },
  form: { gap: 12 },
  error: { padding: 12, borderRadius: radius.control, backgroundColor: colors.dangerSoft },
  submit: { marginTop: 4 },
  forgot: { paddingVertical: 8 },
})
