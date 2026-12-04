import AsyncStorage from '@react-native-async-storage/async-storage'
import { randomUUID } from 'expo-crypto'

const KEY = 'snappo.reporter_id'

let cached: string | null = null

export async function getReporterId(): Promise<string> {
  if (cached) return cached
  const stored = await AsyncStorage.getItem(KEY)
  if (stored) {
    cached = stored
    return stored
  }
  const created = randomUUID()
  await AsyncStorage.setItem(KEY, created)
  cached = created
  return created
}
