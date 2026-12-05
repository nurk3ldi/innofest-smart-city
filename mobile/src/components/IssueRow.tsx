import { Image } from 'expo-image'
import { router } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { mediaUrl } from '../api/client'
import type { Issue } from '../api/types'
import { timeAgo } from '../lib/time'
import { colors, radius } from '../theme'
import StatusChip from './StatusChip'
import Txt from './Txt'

export default function IssueRow({ issue, meta }: { issue: Issue; meta?: string }) {
  const photo = mediaUrl(issue.photo_url)
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/issue/${issue.id}`)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {photo ? (
        <Image source={photo} style={styles.thumb} contentFit="cover" transition={150} />
      ) : (
        <View style={styles.thumb} />
      )}
      <View style={styles.body}>
        <Txt size={15} weight="semibold" numberOfLines={1}>
          {issue.title || issue.category_label}
        </Txt>
        <View style={styles.meta}>
          <StatusChip status={issue.status} label={issue.status_label} />
          <Txt size={12} color={colors.faint} numberOfLines={1} style={styles.flex}>
            {meta ?? timeAgo(issue.updated_at)}
          </Txt>
        </View>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 10,
    borderRadius: radius.card,
    backgroundColor: colors.glass,
  },
  pressed: { transform: [{ scale: 0.98 }], backgroundColor: colors.glassStrong },
  thumb: { width: 64, height: 64, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.06)' },
  body: { flex: 1, gap: 8 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex: { flex: 1 },
})
