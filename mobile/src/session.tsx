import AsyncStorage from '@react-native-async-storage/async-storage'
import * as SecureStore from 'expo-secure-store'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, ApiError, setAuthToken } from './api/client'
import type { CitizenAuth, CitizenMe } from './api/types'
import { getReporterId, resetReporterId, setReporterId } from './reporter'

const TOKEN_KEY = 'snappo.token'
const USER_KEY = 'snappo.user'

type Status = 'loading' | 'signedOut' | 'signedIn'

interface SessionValue {
  status: Status
  user: CitizenMe | null
  reporterId: string
  signIn: (result: CitizenAuth) => Promise<void>
  signOut: () => Promise<void>
}

const SessionContext = createContext<SessionValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading')
  const [user, setUser] = useState<CitizenMe | null>(null)
  const [reporterId, setReporter] = useState('')

  const clear = useCallback(async () => {
    setAuthToken(null)
    await SecureStore.deleteItemAsync(TOKEN_KEY)
    await AsyncStorage.removeItem(USER_KEY)
    setReporter(await resetReporterId())
    setUser(null)
    setStatus('signedOut')
  }, [])

  useEffect(() => {
    let alive = true
    ;(async () => {
      const [token, cachedUser, deviceId] = await Promise.all([
        SecureStore.getItemAsync(TOKEN_KEY),
        AsyncStorage.getItem(USER_KEY),
        getReporterId(),
      ])
      if (!alive) return
      setReporter(deviceId)
      if (!token) {
        setStatus('signedOut')
        return
      }
      setAuthToken(token)
      if (cachedUser) {
        setUser(JSON.parse(cachedUser) as CitizenMe)
        setStatus('signedIn')
      }
      try {
        const me = await api.me()
        if (!alive) return
        if (me.role !== 'citizen') {
          await clear()
          return
        }
        setUser(me)
        setStatus('signedIn')
        await AsyncStorage.setItem(USER_KEY, JSON.stringify(me))
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) await clear()
        else if (!cachedUser) setStatus('signedOut')
      }
    })()
    return () => {
      alive = false
    }
  }, [clear])

  const signIn = useCallback(async (result: CitizenAuth) => {
    setAuthToken(result.token)
    await SecureStore.setItemAsync(TOKEN_KEY, result.token)
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(result.user))
    if (result.user.reporter_id) {
      await setReporterId(result.user.reporter_id)
      setReporter(result.user.reporter_id)
    }
    setUser(result.user)
    setStatus('signedIn')
  }, [])

  const signOut = useCallback(async () => {
    try {
      await api.logout()
    } catch {}
    await clear()
  }, [clear])

  const value = useMemo(
    () => ({ status, user, reporterId, signIn, signOut }),
    [status, user, reporterId, signIn, signOut],
  )
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext)
  if (!value) throw new Error('SessionProvider missing')
  return value
}
