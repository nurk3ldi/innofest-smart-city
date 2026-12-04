import { useEffect, useState } from 'react'

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: InstallPromptEvent | null = null
const listeners = new Set<() => void>()

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  deferred = event as InstallPromptEvent
  listeners.forEach((listener) => listener())
})

window.addEventListener('appinstalled', () => {
  deferred = null
  listeners.forEach((listener) => listener())
})

export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export function useInstall() {
  const [, setTick] = useState(0)

  useEffect(() => {
    const update = () => setTick((value) => value + 1)
    listeners.add(update)
    return () => {
      listeners.delete(update)
    }
  }, [])

  const install = async () => {
    if (!deferred) return
    const event = deferred
    await event.prompt()
    await event.userChoice
    deferred = null
    listeners.forEach((listener) => listener())
  }

  return {
    installed: isStandalone(),
    canPrompt: deferred !== null,
    ios: isIos(),
    install,
  }
}
