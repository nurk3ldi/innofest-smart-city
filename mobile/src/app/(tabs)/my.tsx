import { Search01Icon } from '@hugeicons/core-free-icons'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useMemo, useState } from 'react'
import { Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native'
import { api } from '../../api/client'
import type { Issue } from '../../api/types'
import Glass from '../../components/Glass'
import Icon from '../../components/Icon'
import IssueRow from '../../components/IssueRow'
import Screen from '../../components/Screen'
import { Empty, ErrorState, Loading } from '../../components/States'
import Txt from '../../components/Txt'
import { useSession } from '../../session'
import { colors, font, radius, STATUS_COLOR } from '../../theme'

export default function My() {
  const { reporterId } = useSession()
  const [issues, setIssues] = useState<Issue[] | null>(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    if (!reporterId) return
    setError('')
    try {
      setIssues(await api.myIssues(reporterId))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Қате орын алды')
    }
  }, [reporterId])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  const refresh = async () => {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }

  const filters = useMemo(() => {
    const seen = new Map<string, { label: string; count: number }>()
    for (const issue of issues ?? []) {
      const entry = seen.get(issue.status) ?? { label: issue.status_label, count: 0 }
      entry.count += 1
      seen.set(issue.status, entry)
    }
    return [...seen.entries()]
  }, [issues])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return (issues ?? []).filter(
      (issue) =>
        (status === 'all' || issue.status === status) &&
        (!needle || `${issue.title} ${issue.category_label} ${issue.address}`.toLowerCase().includes(needle)),
    )
  }, [issues, query, status])

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#fff" />}>
      <Glass style={styles.panel}>
        <View style={styles.head}>
          <Txt size={24} weight="bold" style={styles.title}>
            Менің шағымдарым
          </Txt>
          {issues && issues.length > 0 && (
            <View style={styles.count}>
              <Txt size={13} weight="semibold">
                {issues.length}
              </Txt>
            </View>
          )}
        </View>

        {issues && issues.length > 0 && (
          <>
            <View style={styles.search}>
              <Icon icon={Search01Icon} size={18} color={colors.faint} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Іздеу"
                placeholderTextColor={colors.faint}
                selectionColor="#fff"
                style={styles.searchInput}
                returnKeyType="search"
              />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              <Chip label="Барлығы" count={issues.length} active={status === 'all'} onPress={() => setStatus('all')} />
              {filters.map(([code, { label, count }]) => (
                <Chip
                  key={code}
                  label={label}
                  count={count}
                  dot={STATUS_COLOR[code]}
                  active={status === code}
                  onPress={() => setStatus(code)}
                />
              ))}
            </ScrollView>
          </>
        )}

        {issues === null && !error ? (
          <Loading />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : issues!.length === 0 ? (
          <Empty
            title="Әзірге шағым жоқ"
            text="Қаладағы мәселені суретке түсіріңіз — қалғанын ЖИ жасайды."
            action={{ label: 'Шағым жіберу', onPress: () => router.push('/report') }}
          />
        ) : visible.length === 0 ? (
          <Empty title="Ештеңе табылмады" text="Іздеуді немесе сүзгіні өзгертіңіз." />
        ) : (
          <View style={styles.list}>
            {visible.map((issue) => (
              <IssueRow key={issue.id} issue={issue} />
            ))}
          </View>
        )}
      </Glass>
    </Screen>
  )
}

function Chip({
  label,
  count,
  dot,
  active,
  onPress,
}: {
  label: string
  count: number
  dot?: string
  active: boolean
  onPress: () => void
}) {
  const tint = active ? colors.onButton : colors.text
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}
    >
      {dot && <View style={[styles.dot, { backgroundColor: dot }]} />}
      <Txt size={13} weight="semibold" color={tint}>
        {label}
      </Txt>
      <Txt size={12} color={active ? 'rgba(20,19,21,0.55)' : colors.faint}>
        {count}
      </Txt>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  panel: { padding: 14, gap: 14, minHeight: 420 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 6, paddingTop: 8 },
  title: { letterSpacing: -0.5 },
  count: { paddingHorizontal: 9, height: 26, borderRadius: 9, justifyContent: 'center', backgroundColor: colors.glassStrong },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: radius.control,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: colors.glass,
  },
  searchInput: { flex: 1, color: colors.text, fontFamily: font.regular, fontSize: 16, height: '100%' },
  chips: { gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.glass,
  },
  chipActive: { backgroundColor: '#fff' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  list: { gap: 8 },
})
