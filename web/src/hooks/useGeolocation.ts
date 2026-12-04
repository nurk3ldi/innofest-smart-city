import { useCallback, useEffect, useState } from 'react'

export const CITY_CENTER = { lat: 44.8528, lng: 65.5089 }

export type GeoState =
  | { status: 'detecting' }
  | { status: 'ok'; lat: number; lng: number }
  | { status: 'failed' }

const supported = typeof navigator !== 'undefined' && 'geolocation' in navigator

export function useGeolocation() {
  const [state, setState] = useState<GeoState>(supported ? { status: 'detecting' } : { status: 'failed' })

  const request = useCallback(() => {
    if (!supported) return
    navigator.geolocation.getCurrentPosition(
      (position) => setState({ status: 'ok', lat: position.coords.latitude, lng: position.coords.longitude }),
      () => setState({ status: 'failed' }),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    )
  }, [])

  const detect = useCallback(() => {
    if (!supported) return
    setState({ status: 'detecting' })
    request()
  }, [request])

  useEffect(() => {
    request()
  }, [request])

  return { state, detect }
}
