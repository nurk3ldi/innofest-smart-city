import {
  Camera01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  ImageAdd01Icon,
  Location01Icon,
  Refresh01Icon,
  SparklesIcon,
} from '@hugeicons/core-free-icons'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import * as Location from 'expo-location'
import { router } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native'
import { api, type LocalFile } from '../../api/client'
import type { SubmitResult } from '../../api/types'
import Button from '../../components/Button'
import Field from '../../components/Field'
import Glass from '../../components/Glass'
import Icon from '../../components/Icon'
import Screen from '../../components/Screen'
import StatusChip from '../../components/StatusChip'
import Txt from '../../components/Txt'
import { CITY_CENTER } from '../../config'
import { compress } from '../../lib/photo'
import { useSession } from '../../session'
import { colors, radius, SEVERITY_COLOR } from '../../theme'

const MAX_PHOTOS = 5

type Gps = { state: 'locating' } | { state: 'ok'; lat: number; lng: number; accuracy: number | null } | { state: 'none'; reason: string }

export default function Report() {
  const { reporterId } = useSession()
  const [photos, setPhotos] = useState<LocalFile[]>([])
  const [preparing, setPreparing] = useState(false)
  const [gps, setGps] = useState<Gps>({ state: 'locating' })
  const [address, setAddress] = useState('')
  const [text, setText] = useState('')
  const [touched, setTouched] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<SubmitResult | null>(null)

  const locate = useCallback(async () => {
    setGps({ state: 'locating' })
    try {
      const permission = await Location.requestForegroundPermissionsAsync()
      if (permission.status !== 'granted') {
        setGps({ state: 'none', reason: 'Орынға рұқсат берілмеді' })
        return
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
      setGps({
        state: 'ok',
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy,
      })
    } catch {
      setGps({ state: 'none', reason: 'GPS табылмады' })
    }
  }, [])

  useEffect(() => {
    locate()
  }, [locate])

  const addAssets = async (assets: ImagePicker.ImagePickerAsset[]) => {
    setPreparing(true)
    try {
      const room = MAX_PHOTOS - photos.length
      const prepared = await Promise.all(assets.slice(0, room).map((asset, i) => compress(asset, photos.length + i)))
      setPhotos((current) => [...current, ...prepared].slice(0, MAX_PHOTOS))
      setError('')
    } catch {
      setError('Фотоны өңдеу мүмкін болмады')
    } finally {
      setPreparing(false)
    }
  }

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync()
    if (!permission.granted) {
      Alert.alert('Камераға рұқсат жоқ', 'Баптаулардан Snappo-ға камера рұқсатын беріңіз немесе галереядан таңдаңыз.')
      return
    }
    const picked = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 })
    if (!picked.canceled) await addAssets(picked.assets)
  }

  const pickPhotos = async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_PHOTOS - photos.length,
      quality: 1,
    })
    if (!picked.canceled) await addAssets(picked.assets)
  }

  const needAddress = gps.state === 'none'
  const addressError = needAddress && address.trim().length < 3 ? 'Мекенжайды жазыңыз (көше, үй)' : ''
  const photosError = photos.length === 0 ? 'Кемінде бір фото қосыңыз' : ''

  const submit = async () => {
    setTouched(true)
    if (photosError || addressError || gps.state === 'locating') return
    setSubmitting(true)
    setError('')
    try {
      const point = gps.state === 'ok' ? gps : CITY_CENTER
      const submitted = await api.submitIssue({
        reporterId,
        lat: point.lat,
        lng: point.lng,
        text: text.trim(),
        address: needAddress ? address.trim() : undefined,
        files: photos,
      })
      setResult(submitted)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Жіберу мүмкін болмады')
    } finally {
      setSubmitting(false)
    }
  }

  const reset = () => {
    setPhotos([])
    setText('')
    setAddress('')
    setTouched(false)
    setResult(null)
    setError('')
    locate()
  }

  if (result) return <Result result={result} onAgain={reset} />

  if (submitting) {
    return (
      <Screen scroll={false}>
        <Glass style={styles.analyzing}>
          <View style={styles.aiBadge}>
            <Icon icon={SparklesIcon} size={28} color={colors.onButton} />
          </View>
          <Txt size={20} weight="bold" center>
            ЖИ талдап жатыр…
          </Txt>
          <Txt size={14} color={colors.muted} center>
            Мәселенің түрін, қауіптілігін және жауапты мекемені анықтап жатырмыз. Бұл бірнеше секунд алады.
          </Txt>
          <ActivityIndicator color="#fff" style={styles.spinner} />
        </Glass>
      </Screen>
    )
  }

  return (
    <Screen>
      <Glass style={styles.photos}>
        {photos.length === 0 ? (
          <View style={styles.empty}>
            <Txt size={17} weight="semibold" center>
              Фото қосыңыз
            </Txt>
            <Txt size={13} color={colors.muted} center>
              {MAX_PHOTOS} фотоға дейін
            </Txt>
          </View>
        ) : (
          <View style={styles.grid}>
            {photos.map((photo, index) => (
              <View key={photo.uri} style={styles.thumbWrap}>
                <Image source={photo.uri} style={styles.thumb} contentFit="cover" />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Фотоны өшіру"
                  hitSlop={8}
                  onPress={() => setPhotos((current) => current.filter((_, i) => i !== index))}
                  style={styles.remove}
                >
                  <Icon icon={Cancel01Icon} size={14} color={colors.onButton} strokeWidth={2.4} />
                </Pressable>
              </View>
            ))}
          </View>
        )}
        {preparing && <ActivityIndicator color="#fff" />}
        {photos.length < MAX_PHOTOS && (
          <View style={styles.pickRow}>
            <Button label="Суретке түсіру" icon={Camera01Icon} onPress={takePhoto} disabled={preparing} small style={styles.flex} />
            <Button label="Галерея" icon={ImageAdd01Icon} variant="secondary" onPress={pickPhotos} disabled={preparing} small style={styles.flex} />
          </View>
        )}
        {touched && photosError ? (
          <Txt size={13} color={colors.dangerText} center>
            {photosError}
          </Txt>
        ) : null}
      </Glass>

      <Glass style={styles.form}>
        <Txt size={24} weight="bold" style={styles.title}>
          Шағым жіберу
        </Txt>

        <View style={styles.gpsRow}>
          <View style={styles.gpsIcon}>
            <Icon icon={Location01Icon} color={gps.state === 'ok' ? colors.okText : colors.text} />
          </View>
          <View style={styles.flex}>
            <Txt size={14} weight="semibold">
              {gps.state === 'ok' ? 'Орын анықталды' : gps.state === 'locating' ? 'Орын анықталуда…' : 'GPS жоқ'}
            </Txt>
            <Txt size={12} color={colors.faint}>
              {gps.state === 'ok'
                ? gps.accuracy
                  ? `Дәлдігі ±${Math.round(gps.accuracy)} м`
                  : `${gps.lat.toFixed(5)}, ${gps.lng.toFixed(5)}`
                : gps.state === 'none'
                  ? `${gps.reason} — мекенжайды жазыңыз`
                  : 'Бір сәт күтіңіз'}
            </Txt>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Орынды қайта анықтау"
            onPress={locate}
            disabled={gps.state === 'locating'}
            style={({ pressed }) => [styles.gpsIcon, pressed && styles.pressed]}
          >
            {gps.state === 'locating' ? <ActivityIndicator color="#fff" size="small" /> : <Icon icon={Refresh01Icon} />}
          </Pressable>
        </View>

        {needAddress && (
          <Field
            placeholder="Мекенжай: көше, үй нөмірі"
            value={address}
            onChangeText={setAddress}
            maxLength={300}
            error={touched ? addressError : ''}
          />
        )}

        <Field
          placeholder="Не болды? Қысқаша жазыңыз (міндетті емес)"
          value={text}
          onChangeText={setText}
          multiline
          maxLength={2000}
        />

        {error ? (
          <View style={styles.error}>
            <Txt size={14} color={colors.dangerText}>
              {error}
            </Txt>
          </View>
        ) : null}

        <Button label="Жіберу" onPress={submit} disabled={preparing || gps.state === 'locating'} />
        <Txt size={12} color={colors.faint} center>
          Санатты таңдаудың қажеті жоқ — ЖИ өзі анықтайды
        </Txt>
      </Glass>
    </Screen>
  )
}

function Result({ result, onAgain }: { result: SubmitResult; onAgain: () => void }) {
  const issue = result.issue
  return (
    <Screen>
      <Glass style={styles.result}>
        <View style={styles.resultHead}>
          <Icon icon={CheckmarkCircle02Icon} size={30} color={colors.okText} />
          <Txt size={20} weight="bold" style={styles.flex}>
            {result.merged ? 'Сіздің растауыңыз қосылды' : 'Шағым қабылданды'}
          </Txt>
        </View>
        {result.merged && (
          <Txt size={14} color={colors.muted}>
            Бұл мәселе бұрын тіркелген. Енді оны {issue.reports_count + issue.confirmations_count} адам растады — басымдығы өсті.
          </Txt>
        )}

        <View style={styles.aiCard}>
          <View style={styles.aiHead}>
            <Icon icon={SparklesIcon} size={16} color={colors.accent} />
            <Txt size={13} weight="semibold" color={colors.accent}>
              {result.ai_available ? 'ЖИ талдауы' : 'ЖИ уақытша қолжетімсіз — бақылаушы қарайды'}
            </Txt>
          </View>
          <Txt size={18} weight="bold">
            {issue.title || 'Жаңа мәселе'}
          </Txt>
          <View style={styles.chips}>
            <StatusChip status={issue.status} label={issue.status_label} />
            <StatusChip status="" label={issue.category_label} dot={colors.muted} />
            <StatusChip status="" label={issue.severity_label} dot={SEVERITY_COLOR[issue.severity]} />
          </View>
          {issue.summary ? (
            <Txt size={14} color={colors.muted}>
              {issue.summary}
            </Txt>
          ) : null}
          {(issue.organization ?? issue.suggested_organization) && (
            <View style={styles.org}>
              <Txt size={12} color={colors.faint}>
                Жауапты мекеме
              </Txt>
              <Txt size={15} weight="semibold">
                {(issue.organization ?? issue.suggested_organization)!.name}
              </Txt>
            </View>
          )}
        </View>

        {issue.warranty_case && (
          <View style={styles.warranty}>
            <Txt size={14} weight="semibold" color={colors.accent}>
              Кепілдік жағдайы
            </Txt>
            <Txt size={13} color={colors.muted}>
              Бұл жер бұрын жөнделген және кепілдік мерзімі әлі бітпеген. Мердігер өз есебінен түзетуі керек.
            </Txt>
          </View>
        )}

        <Button label="Шағымды ашу" onPress={() => router.push(`/issue/${issue.id}`)} />
        <Button label="Тағы жіберу" variant="secondary" onPress={onAgain} />
      </Glass>
    </Screen>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  photos: { gap: 14, minHeight: 200, justifyContent: 'center' },
  empty: { gap: 4, paddingVertical: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumbWrap: { width: '31.5%', aspectRatio: 1 },
  thumb: { width: '100%', height: '100%', borderRadius: 16 },
  remove: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  pickRow: { flexDirection: 'row', gap: 8 },
  form: { gap: 12 },
  title: { letterSpacing: -0.5, marginBottom: 4 },
  gpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 8,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: colors.glass,
  },
  gpsIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.glassStrong,
  },
  pressed: { transform: [{ scale: 0.94 }] },
  error: { padding: 12, borderRadius: radius.control, backgroundColor: colors.dangerSoft },
  analyzing: { marginTop: 'auto', marginBottom: 'auto', alignItems: 'center', gap: 12, paddingVertical: 36 },
  aiBadge: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    marginBottom: 4,
  },
  spinner: { marginTop: 8 },
  result: { gap: 14 },
  resultHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  aiCard: { gap: 10, padding: 16, borderRadius: 20, backgroundColor: colors.glass },
  aiHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  org: { gap: 2, paddingTop: 4 },
  warranty: { gap: 4, padding: 14, borderRadius: 18, backgroundColor: 'rgba(255,138,61,0.12)' },
})
