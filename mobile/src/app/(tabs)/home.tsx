import { SparklesIcon } from '@hugeicons/core-free-icons'
import { router } from 'expo-router'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { RefreshControl, StyleSheet, View } from 'react-native'
import { api } from '../../api/client'
import type { CityBrief, Issue } from '../../api/types'
import Glass from '../../components/Glass'
import Icon from '../../components/Icon'
import IssueMap from '../../components/IssueMap'
import IssueRow from '../../components/IssueRow'
import Screen from '../../components/Screen'
import { ErrorState, Loading } from '../../components/States'
import Txt from '../../components/Txt'
import { CITY_CENTER } from '../../config'
import { distanceMeters, formatDistance } from '../../lib/time'
import { useSession } from '../../session'
import { colors, STATUS_COLOR } from '../../theme'

const OPEN = new Set(['new', 'assigned', 'in_progress'])

export default function Home() {
  const { user } = useSession()
  const [issues, setIssues] = useState<Issue[] | null>(null)
  const [brief, setBrief] = useState<CityBrief | null>(null)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    setError('')
    try {
      const [list, city] = await Promise.all([api.listIssues(), api.cityBrief().catch(() => null)])
      setIssues(list)
      setBrief(city)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const refresh = async () => {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }

  const nearby = useMemo(
    () =>
      (issues ?? [])
        .filter((issue) => OPEN.has(issue.status))
        .map((issue) => ({ issue, distance: distanceMeters(CITY_CENTER, issue) }))
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 4),
    [issues],
  )

  const firstName = user?.full_name.split(' ')[0] ?? ''

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#fff" />}>
      <View style={styles.greeting}>
        <Txt size={26} weight="bold" style={styles.tight}>
          Сәлем{firstName ? `, ${firstName}` : ''}!
        </Txt>
        <Txt size={15} color={colors.muted}>
          Қаладағы мәселелер картасы
        </Txt>
      </View>

      {issues === null && !error ? (
        <Glass>
          <Loading />
        </Glass>
      ) : error ? (
        <Glass>
          <ErrorState message={error} onRetry={load} />
        </Glass>
      ) : (
        <>
          <IssueMap issues={issues ?? []} />
          <View style={styles.legend}>
            {[
              ['new', 'Жаңа'],
              ['assigned', 'Мекемеде'],
              ['in_progress', 'Жұмыста'],
            ].map(([status, label]) => (
              <View key={status} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: STATUS_COLOR[status] }]} />
                <Txt size={12} color={colors.muted}>
                  {label}
                </Txt>
              </View>
            ))}
          </View>

          {brief && (
            <Glass style={styles.brief}>
              <View style={styles.briefHead}>
                <Txt size={18} weight="bold">
                  Қала бүгін
                </Txt>
                <View style={styles.aiChip}>
                  <Icon icon={SparklesIcon} size={14} color={colors.onButton} />
                  <Txt size={12} weight="semibold" color={colors.onButton}>
                    ЖИ шолуы
                  </Txt>
                </View>
              </View>
              <View style={styles.stats}>
                <Stat value={brief.open} label="ашық" />
                <Stat value={brief.resolved} label="шешілді" />
                <Stat
                  value={brief.avg_resolution_hours != null ? `${(brief.avg_resolution_hours / 24).toFixed(1)} к` : '—'}
                  label="орташа мерзім"
                />
              </View>
              <Txt size={14} color={colors.muted} style={styles.briefText}>
                {brief.available && brief.text ? brief.text : 'ЖИ шолуы қазір дайындалуда'}
              </Txt>
            </Glass>
          )}

          <Glass style={styles.section}>
            <View style={styles.sectionHead}>
              <Txt size={18} weight="bold">
                Жақын маңда
              </Txt>
              <Txt size={12} color={colors.faint}>
                Орталықтан
              </Txt>
            </View>
            {nearby.length === 0 ? (
              <Txt size={14} color={colors.muted}>
                Ашық мәселе жоқ
              </Txt>
            ) : (
              nearby.map(({ issue, distance }) => (
                <IssueRow key={issue.id} issue={issue} meta={`${formatDistance(distance)} · ${issue.confirmations_count + issue.reports_count} адам`} />
              ))
            )}
            <Txt size={14} weight="semibold" color={colors.accent} onPress={() => router.push('/report')} style={styles.cta}>
              Жаңа мәселе көрдіңіз бе? Шағым жіберу →
            </Txt>
          </Glass>
        </>
      )}
    </Screen>
  )
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <View style={styles.stat}>
      <Txt size={22} weight="bold">
        {value}
      </Txt>
      <Txt size={12} color={colors.faint}>
        {label}
      </Txt>
    </View>
  )
}

const styles = StyleSheet.create({
  greeting: { paddingHorizontal: 8, paddingTop: 10, paddingBottom: 4, gap: 2 },
  tight: { letterSpacing: -0.5 },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 16, paddingVertical: 2 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  brief: { gap: 14 },
  briefHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  aiChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 26,
    paddingHorizontal: 9,
    borderRadius: 9,
    backgroundColor: '#fff',
  },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, padding: 12, borderRadius: 16, backgroundColor: colors.glass, gap: 2 },
  briefText: { lineHeight: 21 },
  section: { gap: 10, padding: 14 },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 6, paddingTop: 4 },
  cta: { textAlign: 'center', paddingTop: 8, paddingBottom: 4 },
})
