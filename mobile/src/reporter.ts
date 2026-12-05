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
  return resetReporterId()
}

export async function setReporterId(id: string): Promise<void> {
  cached = id
  await AsyncStorage.setItem(KEY, id)
}

export async function resetReporterId(): Promise<string> {
  const created = randomUUID()
  await setReporterId(created)
  return created
}
