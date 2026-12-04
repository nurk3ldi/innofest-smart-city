import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import ReportPage from './pages/ReportPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/report" element={<ReportPage />} />
        <Route path="*" element={<Navigate to="/report" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
