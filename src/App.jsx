import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './lib/auth'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'

// Each page is downloaded on its own, so the first screen opens faster.
// Once the app is idle, the rest are fetched so moving between pages stays instant.
const loaders = []
const page = load => { loaders.push(load); return lazy(load) }
const Landing = page(() => import('./pages/Landing'))
const Residents = page(() => import('./pages/Residents'))
const Tasks = page(() => import('./pages/Tasks'))
const Incidents = page(() => import('./pages/Incidents'))
const Claims = page(() => import('./pages/Claims'))
const Compliance = page(() => import('./pages/Compliance'))
const Reports = page(() => import('./pages/Reports'))
const Shifts = page(() => import('./pages/Shifts'))
const ResidentProfile = page(() => import('./pages/ResidentProfile'))
const Settings = page(() => import('./pages/Settings'))
const Report = page(() => import('./pages/Report'))
const Leave = page(() => import('./pages/Leave'))
function AdminOnly({ children }) { const { isAdmin } = useAuth(); return isAdmin ? children : <Navigate to="/app/dashboard" replace /> }
const IncidentDetail = page(() => import('./pages/Details').then(m => ({ default: m.IncidentDetail })))
const ClaimDetail = page(() => import('./pages/Details').then(m => ({ default: m.ClaimDetail })))
const ComplianceDetail = page(() => import('./pages/Details').then(m => ({ default: m.ComplianceDetail })))

if (typeof window !== 'undefined') window.addEventListener('load', () => setTimeout(() => loaders.forEach(l => l().catch(() => {})), 2500))

function Private({ children }) {
  const { user } = useAuth()
  return user ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <Suspense fallback={null}><Routes>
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
    </Routes></Suspense>
  )
}
