import { useState } from 'react'

const KEY = 'reporter_id'

function readOrCreate(): string {
  try {
    const existing = localStorage.getItem(KEY)
    if (existing && existing.length >= 8) return existing
    const created = crypto.randomUUID()
    localStorage.setItem(KEY, created)
    return created
  } catch {
    return crypto.randomUUID()
  }
}

export function useReporterId(): string {
  const [id] = useState(readOrCreate)
  return id
}
