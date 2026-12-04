import { useEffect, useState } from 'react'

export type Theme = 'warm' | 'black'

const KEY = 'snappo-theme'
const COLORS: Record<Theme, string> = { warm: '#2e2c2e', black: '#0b0b0c' }

export function readTheme(): Theme {
  try {
    return localStorage.getItem(KEY) === 'black' ? 'black' : 'warm'
  } catch {
    return 'warm'
  }
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement
  if (theme === 'black') root.dataset.theme = 'black'
  else delete root.dataset.theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLORS[theme])
}

export function useTheme(): [Theme, (theme: Theme) => void] {
  const [theme, setTheme] = useState<Theme>(readTheme)

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== KEY) return
      const next = readTheme()
      setTheme(next)
      applyTheme(next)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const change = (next: Theme) => {
    try {
      localStorage.setItem(KEY, next)
    } catch {
      return
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const doc = document as Document & { startViewTransition?: (update: () => void) => unknown }
    if (doc.startViewTransition && !reduce) doc.startViewTransition(() => applyTheme(next))
    else applyTheme(next)
    setTheme(next)
  }

  return [theme, change]
}
