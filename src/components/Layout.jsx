import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import Logo from './Logo'
import LangToggle from './LangToggle'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'

const I = {
  dashboard: 'M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z',
  residents: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c.8-4 3.6-6 7-6s6.2 2 7 6M16 3.5a4 4 0 0 1 0 7.5M19 15c1.7.9 2.7 2.8 3 6',
  tasks: 'M5 4h14v17H5zM9 11l2 2 4-4M9 17h6',
  incidents: 'M12 3 2 20h20zM12 10v4M12 17v.5',
  claims: 'M4 6h16v12H4zM4 10h16M8 15h3',
  compliance: 'M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6zM9 12l2 2 4-4',
  reports: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
}
const Icon = ({ d }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)

export default function Layout() {
  const { user, isAdmin, signOut } = useAuth()
  const { t } = useLang()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const items = ['dashboard', 'residents', 'tasks', 'incidents', 'claims', 'compliance', ...(isAdmin ? ['reports'] : [])]
  const initials = (user?.full_name || '?').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="shell">
      <aside className={`side ${open ? 'open' : ''}`}>
        <div className="side-top">
          <Logo light size={30} />
          <button className="menu-btn" onClick={() => setOpen(o => !o)} aria-label="Menu">☰</button>
        </div>
        <nav onClick={() => setOpen(false)}>
          {items.map(k => (
            <NavLink key={k} to={`/app/${k}`} className={({ isActive }) => (isActive ? 'on' : '')}>
              <Icon d={I[k]} /><span>{t(k)}</span>
            </NavLink>
          ))}
        </nav>
        <div className="side-user">
          <span className="avatar">{initials}</span>
          <div><b>{user?.full_name}</b><small>{user?.role} · {user?.worker_id}</small></div>
        </div>
        <button className="side-logout" onClick={() => { signOut(); nav('/') }}>{t('logout')}</button>
      </aside>
      <div className="main">
        <header className="topbar">
          <div />
          <LangToggle />
        </header>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  )
}
