import { useEffect } from 'react'

export function useDarkRoot() {
  useEffect(() => {
    const root = document.documentElement
    const previous = root.style.background
    root.style.background = '#2e2c2e'
    return () => {
      root.style.background = previous
    }
  }, [])
}
