import { Outlet } from 'react-router'
import AppHeader from './AppHeader'

export default function AppLayout() {
  return (
    <>
      <AppHeader />
      <Outlet />
    </>
  )
}
