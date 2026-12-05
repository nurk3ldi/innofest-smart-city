import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AppState } from 'react-native'
import { api } from './api/client'
import type { AppNotification } from './api/types'
import { useSession } from './session'

interface NotificationsValue {
  items: AppNotification[]
  unread: number
  loaded: boolean
  refresh: () => Promise<void>
  markRead: () => Promise<void>
}

const NotificationsContext = createContext<NotificationsValue | null>(null)

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { reporterId } = useSession()
  const [items, setItems] = useState<AppNotification[]>([])
  const [loaded, setLoaded] = useState(false)

  const refresh = useCallback(async () => {
    if (!reporterId) return
    try {
      setItems(await api.notifications(reporterId))
    } catch {
    } finally {
      setLoaded(true)
    }
  }, [reporterId])

  useEffect(() => {
    refresh()
    const timer = setInterval(refresh, 60_000)
    const sub = AppState.addEventListener('change', (state) => state === 'active' && refresh())
    return () => {
      clearInterval(timer)
      sub.remove()
    }
  }, [refresh])

  const markRead = useCallback(async () => {
    if (!reporterId || !items.some((item) => !item.is_read)) return
    setItems((current) => current.map((item) => ({ ...item, is_read: true })))
    try {
      await api.readNotifications(reporterId)
    } catch {}
  }, [reporterId, items])

  const value = useMemo(
    () => ({ items, unread: items.filter((item) => !item.is_read).length, loaded, refresh, markRead }),
    [items, loaded, refresh, markRead],
  )
  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
}

export function useNotifications(): NotificationsValue {
  const value = useContext(NotificationsContext)
  if (!value) throw new Error('NotificationsProvider missing')
  return value
}
