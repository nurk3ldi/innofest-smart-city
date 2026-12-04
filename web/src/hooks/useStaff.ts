import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { ApiError, api } from '../api/client'
import type { Me, StaffRole } from '../api/types'

export function staffHome(role: StaffRole): string {
  if (role === 'organization') return '/organization'
  if (role === 'akimat') return '/akimat'
  if (role === 'admin') return '/admin'
  return '/moderator'
}

export function useStaff(role: StaffRole): {
  me: Me | null
  setMe: (me: Me) => void
  logout: () => Promise<void>
} {
  const navigate = useNavigate()
  const [me, setMe] = useState<Me | null>(null)

  useEffect(() => {
    let active = true
    api
      .me()
      .then((user) => {
        if (!active) return
        if (user.role !== role && user.role !== 'admin') {
          navigate(staffHome(user.role), { replace: true })
          return
        }
        setMe(user)
      })
      .catch((caught) => {
        if (active && caught instanceof ApiError && caught.status === 401) navigate('/login', { replace: true })
      })
    return () => {
      active = false
    }
  }, [navigate, role])

  const logout = async () => {
    await api.logout().catch(() => undefined)
    navigate('/login', { replace: true })
  }

  return { me, setMe, logout }
}
