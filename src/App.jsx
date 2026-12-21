import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './lib/auth'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Residents from './pages/Residents'
import Tasks from './pages/Tasks'
import Incidents from './pages/Incidents'
import Claims from './pages/Claims'
import Compliance from './pages/Compliance'
import Reports from './pages/Reports'
import Shifts from './pages/Shifts'
import ResidentProfile from './pages/ResidentProfile'
import Settings from './pages/Settings'
import Report from './pages/Report'
import Leave from './pages/Leave'
function AdminOnly({ children }) { const { isAdmin } = useAuth(); return isAdmin ? children : <Navigate to="/app/dashboard" replace /> }
import { IncidentDetail, ClaimDetail, ComplianceDetail } from './pages/Details'

function Private({ children }) {
  const { user } = useAuth()
  return user ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/app" element={<Private><Layout /></Private>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="residents" element={<Residents />} />
        <Route path="residents/:id" element={<ResidentProfile />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="incidents" element={<Incidents />} />
        <Route path="incidents/:id" element={<IncidentDetail />} />
        <Route path="claims" element={<Claims />} />
        <Route path="claims/:id" element={<ClaimDetail />} />
        <Route path="report" element={<Report />} />
        <Route path="compliance" element={<AdminOnly><Compliance /></AdminOnly>} />
        <Route path="compliance/:id" element={<AdminOnly><ComplianceDetail /></AdminOnly>} />
        <Route path="shifts" element={<Shifts />} />
        <Route path="reports" element={<AdminOnly><Reports /></AdminOnly>} />
        <Route path="leave" element={<Leave />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
