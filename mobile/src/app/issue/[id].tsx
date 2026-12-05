import { CheckmarkCircle02Icon, SparklesIcon, ViewIcon } from '@hugeicons/core-free-icons'
import { Image } from 'expo-image'
import { useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { api, mediaUrl } from '../../api/client'
import type { IssueDetail } from '../../api/types'
import Button from '../../components/Button'
import Field from '../../components/Field'
import Glass from '../../components/Glass'
import Icon from '../../components/Icon'
import Screen from '../../components/Screen'
import { ErrorState, Loading } from '../../components/States'
import StatusChip from '../../components/StatusChip'
import TopNav from '../../components/TopNav'
import Txt from '../../components/Txt'
import { formatDate, formatDateTime } from '../../lib/time'
import { useSession } from '../../session'
import { colors, radius, SEVERITY_COLOR, STATUS_COLOR } from '../../theme'

const ACTOR: Record<string, string> = {
  citizen: 'Тұрғын',
  ai: 'ЖИ',
  moderator: 'Бақылаушы',
  organization: 'Мекеме',
}

export default function IssueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const issueId = Number(id)
  const { reporterId } = useSession()
  const { width } = useWindowDimensions()
  const [issue, setIssue] = useState<IssueDetail | null>(null)
  const [mine, setMine] = useState(false)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [disputing, setDisputing] = useState(false)
  const [comment, setComment] = useState('')
  const [page, setPage] = useState(0)

  const load = useCallback(async () => {
    setError('')
    try {
      const [detail, my] = await Promise.all([api.getIssue(issueId), api.myIssues(reporterId).catch(() => [])])
      setIssue(detail)
      setMine(my.some((item) => item.id === issueId))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды')
    }
  }, [issueId, reporterId])

  useEffect(() => {
    load()
  }, [load])

  const run = async (action: () => Promise<IssueDetail>, after?: () => void) => {
    setBusy(true)
    setActionError('')
    try {
      setIssue(await action())
      after?.()
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Қате орын алды')
    } finally {
      setBusy(false)
    }
  }

  const refresh = async () => {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }

  if (!issue) {
    return (
      <Screen header={false} bottomInset={24}>
        <TopNav title={`Шағым #${issueId}`} />
        <Glass>{error ? <ErrorState message={error} onRetry={load} /> : <Loading />}</Glass>
      </Screen>
    )
  }

  const photos = issue.media.filter((item) => item.kind === 'photo').map((item) => mediaUrl(item.url)!)
  if (photos.length === 0 && issue.photo_url) photos.push(mediaUrl(issue.photo_url)!)
  const slide = width - 20
  const people = issue.reports_count + issue.confirmations_count
  const canFeedback = mine && issue.status === 'resolved' && !issue.citizen_feedback
  const canConfirm = !mine && ['new', 'assigned', 'in_progress'].includes(issue.status)
  const organization = issue.organization ?? issue.suggested_organization

  return (
    <Screen header={false} bottomInset={24} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#fff" />}>
      <TopNav title={`Шағым #${issue.id}`} />

      {photos.length > 0 && (
        <View>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(event) => setPage(Math.round(event.nativeEvent.contentOffset.x / slide))}
            style={styles.gallery}
          >
            {photos.map((uri) => (
              <Image key={uri} source={uri} style={[styles.photo, { width: slide }]} contentFit="cover" transition={150} />
            ))}
          </ScrollView>
          {photos.length > 1 && (
            <View style={styles.dots}>
              {photos.map((uri, index) => (
                <View key={uri} style={[styles.pageDot, index === page && styles.pageDotActive]} />
              ))}
            </View>
          )}
        </View>
      )}

      <Glass style={styles.card}>
        <Txt size={22} weight="bold" style={styles.title}>
          {issue.title || issue.category_label}
        </Txt>
        <View style={styles.chips}>
          <StatusChip status={issue.status} label={issue.status_label} />
          <StatusChip status="" label={issue.category_label} dot={colors.muted} />
          <StatusChip status="" label={issue.severity_label} dot={SEVERITY_COLOR[issue.severity]} />
          {issue.warranty_case && <StatusChip status="" label="Кепілдік" dot={colors.accent} />}
        </View>
        {issue.summary && issue.summary !== issue.title ? (
          <Txt size={15} color={colors.muted} style={styles.summary}>
            {issue.summary}
          </Txt>
        ) : null}
        <View style={styles.facts}>
          <Fact label="Жауапты мекеме" value={organization ? organization.name : 'Анықталуда'} hint={!issue.organization && organization ? 'ЖИ ұсынысы' : undefined} />
          {issue.address ? <Fact label="Мекенжай" value={issue.address} /> : null}
          <Fact label="Растағандар" value={`${people} адам`} />
          <Fact label="Тіркелді" value={formatDate(issue.created_at)} />
        </View>
        {issue.rejection_reason ? (
          <View style={styles.rejected}>
            <Txt size={13} weight="semibold" color={colors.dangerText}>
              Қабылданбады
            </Txt>
            <Txt size={14} color={colors.muted}>
              {issue.rejection_reason}
            </Txt>
          </View>
        ) : null}
        {canConfirm && (
          <Button
            label="Мен де көрдім"
            icon={ViewIcon}
            variant="secondary"
            loading={busy}
            onPress={() => run(() => api.confirm(issue.id, reporterId), () => setMine(true))}
          />
        )}
        {actionError && !canFeedback ? (
          <Txt size={13} color={colors.dangerText}>
            {actionError}
          </Txt>
        ) : null}
      </Glass>

      {issue.status === 'resolved' && (
        <Glass style={styles.card}>
          <Txt size={18} weight="bold">
            Жөндеу нәтижесі
          </Txt>
          <View style={styles.compare}>
            <BeforeAfter label="Дейін" uri={mediaUrl(issue.photo_url)} />
            <BeforeAfter label="Кейін" uri={mediaUrl(issue.after_photo_url)} />
          </View>
          {issue.fix_verified !== null && (
            <View style={[styles.verify, { backgroundColor: issue.fix_verified ? colors.okSoft : colors.dangerSoft }]}>
              <View style={styles.row}>
                <Icon icon={SparklesIcon} size={16} color={issue.fix_verified ? colors.okText : colors.dangerText} />
                <Txt size={13} weight="semibold" color={issue.fix_verified ? colors.okText : colors.dangerText}>
                  {issue.fix_verified ? 'ЖИ жөндеуді растады' : 'ЖИ жөндеуге күмәнданады'}
                </Txt>
              </View>
              {issue.fix_comment ? (
                <Txt size={13} color={colors.muted}>
                  {issue.fix_comment}
                </Txt>
              ) : null}
            </View>
          )}
          <View style={styles.facts}>
            {issue.contractor ? <Fact label="Мердігер" value={issue.contractor} /> : null}
            {issue.warranty_until ? <Fact label="Кепілдік" value={`${formatDate(issue.warranty_until)} дейін`} /> : null}
            {issue.resolved_at ? <Fact label="Шешілді" value={formatDate(issue.resolved_at)} /> : null}
          </View>

          {issue.citizen_feedback === 'confirmed' && (
            <View style={styles.row}>
              <Icon icon={CheckmarkCircle02Icon} size={18} color={colors.okText} />
              <Txt size={14} color={colors.okText}>
                Сіз жөндеуді растадыңыз
              </Txt>
            </View>
          )}

          {canFeedback && (
            <View style={styles.feedback}>
              <Txt size={16} weight="semibold">
                Мәселе шынымен шешілді ме?
              </Txt>
              {disputing ? (
                <>
                  <Field
                    placeholder="Не дұрыс емес? Қысқаша жазыңыз"
                    value={comment}
                    onChangeText={setComment}
                    multiline
                    maxLength={1000}
                  />
                  <Button
                    label="Қайта ашу"
                    variant="danger"
                    loading={busy}
                    onPress={() => run(() => api.feedback(issue.id, reporterId, false, comment.trim()), () => setDisputing(false))}
                  />
                  <Button label="Болдырмау" variant="secondary" onPress={() => setDisputing(false)} />
                </>
              ) : (
                <View style={styles.row}>
                  <Button
                    label="Иә, шешілді"
                    loading={busy}
                    onPress={() => run(() => api.feedback(issue.id, reporterId, true))}
                    style={styles.flex}
                  />
                  <Button label="Жоқ" variant="secondary" onPress={() => setDisputing(true)} style={styles.flex} />
                </View>
              )}
              {actionError ? (
                <Txt size={13} color={colors.dangerText}>
                  {actionError}
                </Txt>
              ) : null}
            </View>
          )}
        </Glass>
      )}

      {issue.warranty && (
        <Glass style={styles.card}>
          <Txt size={18} weight="bold" color={colors.accent}>
            Кепілдік жағдайы
          </Txt>
          <Txt size={14} color={colors.muted}>
            Бұл жер {issue.warranty.fixed_at ? formatDate(issue.warranty.fixed_at) : 'бұрын'} жөнделген
            {issue.warranty.contractor ? ` (${issue.warranty.contractor})` : ''}. Кепілдік{' '}
            {issue.warranty.warranty_until ? `${formatDate(issue.warranty.warranty_until)} дейін` : 'әлі күшінде'} — мердігер өз
            есебінен түзетуі тиіс.
          </Txt>
          {issue.warranty.ai_comment ? (
            <Txt size={13} color={colors.faint}>
              ЖИ: {issue.warranty.ai_comment}
            </Txt>
          ) : null}
        </Glass>
      )}

      {issue.events.length > 0 && (
        <Glass style={styles.card}>
          <Txt size={18} weight="bold">
            Барысы
          </Txt>
          <View>
            {[...issue.events].reverse().map((event, index, list) => (
              <View key={`${event.created_at}-${index}`} style={styles.event}>
                <View style={styles.rail}>
                  <View style={[styles.eventDot, { backgroundColor: STATUS_COLOR[event.status] ?? '#fff' }]} />
                  {index < list.length - 1 && <View style={styles.line} />}
                </View>
                <View style={styles.eventBody}>
                  <Txt size={14} weight="semibold">
                    {event.status_label}
                  </Txt>
                  <Txt size={12} color={colors.faint}>
                    {formatDateTime(event.created_at)} · {ACTOR[event.actor] ?? event.actor}
                  </Txt>
                  {event.note ? (
                    <Txt size={13} color={colors.muted}>
                      {event.note}
                    </Txt>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        </Glass>
      )}
    </Screen>
  )
}

function Fact({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <View style={styles.fact}>
      <Txt size={12} color={colors.faint}>
        {label}
        {hint ? ` · ${hint}` : ''}
      </Txt>
      <Txt size={15} weight="medium">
        {value}
      </Txt>
    </View>
  )
}

function BeforeAfter({ label, uri }: { label: string; uri: string | null }) {
  return (
    <View style={styles.flex}>
      {uri ? <Image source={uri} style={styles.compareImage} contentFit="cover" /> : <View style={styles.compareImage} />}
      <View style={styles.compareLabel}>
        <Txt size={12} weight="semibold" color={colors.onButton}>
          {label}
        </Txt>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  gallery: { borderRadius: radius.panel },
  photo: { height: 280, borderRadius: radius.panel },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 },
  pageDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.faint },
  pageDotActive: { width: 18, backgroundColor: '#fff' },
  card: { gap: 14 },
  title: { letterSpacing: -0.4, lineHeight: 28 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  summary: { lineHeight: 22 },
  facts: { gap: 12 },
  fact: { gap: 2 },
  rejected: { gap: 4, padding: 14, borderRadius: 18, backgroundColor: colors.dangerSoft },
  compare: { flexDirection: 'row', gap: 8 },
  compareImage: { width: '100%', aspectRatio: 1, borderRadius: 18, backgroundColor: colors.glass },
  compareLabel: {
    position: 'absolute',
    left: 8,
    top: 8,
    paddingHorizontal: 8,
    height: 24,
    borderRadius: 8,
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  verify: { gap: 6, padding: 14, borderRadius: 18 },
  feedback: { gap: 10, paddingTop: 4 },
  event: { flexDirection: 'row', gap: 12 },
  rail: { width: 12, alignItems: 'center' },
  eventDot: { width: 10, height: 10, borderRadius: 5, marginTop: 5 },
  line: { flex: 1, width: 2, marginVertical: 4, backgroundColor: colors.line },
  eventBody: { flex: 1, gap: 2, paddingBottom: 16 },
})
