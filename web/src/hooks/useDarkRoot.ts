import { useEffect } from 'react'

export function useDarkRoot() {
  useEffect(() => {
    const root = document.documentElement
    const previous = root.style.background
    root.style.background = 'var(--page-solid)'
    return () => {
      root.style.background = previous
    }
  }, [])
}
