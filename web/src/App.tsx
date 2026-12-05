import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import AccountPage from './pages/AccountPage'
import AdminPage from './pages/AdminPage'
import AkimatPage from './pages/AkimatPage'
import LandingPage from './pages/LandingPage'
import HomePage from './pages/HomePage'
import MyIssuesPage from './pages/MyIssuesPage'
import LoginPage from './pages/LoginPage'
import ModeratorPage from './pages/ModeratorPage'
import OrganizationPage from './pages/OrganizationPage'
import ReportPage from './pages/ReportPage'
import ResetPage from './pages/ResetPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/report" element={<ReportPage />} />
        <Route path="/my" element={<MyIssuesPage />} />
        <Route path="/my/:id" element={<MyIssuesPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/reset" element={<ResetPage />} />
        <Route path="/moderator" element={<ModeratorPage />} />
        <Route path="/organization" element={<OrganizationPage />} />
        <Route path="/akimat" element={<AkimatPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/map" element={<Navigate to="/home" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
