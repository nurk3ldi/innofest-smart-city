import { useEffect } from 'react'
import { api } from './api/client'

export default function App() {
  useEffect(() => {
    api.health().catch(() => undefined)
  }, [])

  return <div />
}
