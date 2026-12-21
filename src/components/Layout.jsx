import { clearData, dataAt } from '../lib/api'
import { SAVER_MODE } from '../lib/config'
import { useEffect, useState } from 'react'
import { loadStaff } from '../lib/tasks'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Logo from './Logo'
import LangToggle from './LangToggle'
import HearthLine from './HearthLine'
import Sos from './Sos'
import { useTheme } from '../lib/theme'
import { initials as toInitials } from '../lib/risk'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { leave } from '../lib/supa'

const I = {
  home: 'M3 11 12 3l9 8M5 10v11h5v-6h4v6h5V10',
  dashboard: 'M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z',
  residents: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c.8-4 3.6-6 7-6s6.2 2 7 6M16 3.5a4 4 0 0 1 0 7.5M19 15c1.7.9 2.7 2.8 3 6',
  tasks: 'M5 4h14v17H5zM9 11l2 2 4-4M9 17h6',
  report: 'M12 3 2 20h20zM12 10v4M12 17v.5',
  incidents: 'M12 3 2 20h20zM12 10v4M12 17v.5',
  claims: 'M4 6h16v12H4zM4 10h16M8 15h3',
  compliance: 'M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6zM9 12l2 2 4-4',
  shifts: 'M4 5h16v16H4zM4 10h16M9 3v4M15 3v4M8 14h3M13 14h3M8 18h3',
  leave: 'M4 5h16v16H4zM4 10h16M9 3v4M15 3v4M9 15l2 2 4-4',
  reports: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.1V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 20.9 10H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
}
const Icon = ({ d }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)

export default function Layout() {
  const { user, isAdmin, signOut } = useAuth()
  const { t, lang } = useLang()
  const nav = useNavigate()
  const loc = useLocation()
  const [open, setOpen] = useState(false)
  const [theme, setTheme] = useTheme()
  const [, setStaffReady] = useState(0)
  const [pend, setPend] = useState(0)
  useEffect(() => {
    if (!isAdmin) return
    const get = () => leave.pending().then(r => setPend((r || []).length)).catch(() => {})
    get(); window.addEventListener('hearthline:leave', get); return () => window.removeEventListener('hearthline:leave', get)
  }, [isAdmin])
  useEffect(() => { loadStaff().then(() => setStaffReady(n => n + 1)).catch(() => {}) }, [])
  const items = isAdmin ? ['dashboard', 'residents', 'tasks', 'shifts', 'incidents', 'claims', 'compliance', 'leave', 'reports', 'settings'] : ['dashboard', 'tasks', 'residents', 'report', 'shifts', 'leave', 'settings']
  const initials = toInitials(user?.full_name)
  const page0 = loc.pathname.split('/')[2] || 'dashboard'
  const page = !isAdmin && (page0 === 'incidents' || page0 === 'claims') ? 'report' : page0
  const idx = Math.max(0, items.indexOf(page))
  const title = page === 'shifts' && !isAdmin ? t('myShifts') : t(page)
  useEffect(() => { document.title = `${title} · Hearthline` }, [title])
  const at = dataAt()

  return (
    <div className={`shell ${isAdmin ? '' : 'is-carer'}`} data-theme={theme}>
      <aside className={`side ${open ? 'open' : ''}`}>
        <div className="side-top">
          <Logo light size={30} />
          <button className="menu-btn" onClick={() => setOpen(o => !o)} aria-label="Menu">☰</button>
        </div>
        <nav onClick={() => setOpen(false)}>
          {items.map(k => (
            <NavLink key={k} to={`/app/${k}`} className={({ isActive }) => (isActive ? 'on' : '')}>
              <Icon d={I[k]} /><span>{t(k)}</span>{k === 'leave' && pend > 0 && <em className="nav-badge" aria-label={`${pend} ${t('lvPending')}`}>{pend}</em>}
            </NavLink>
          ))}
        </nav>
        <NavLink to="/app/settings" className="side-user" onClick={() => setOpen(false)} title={t('settings')}>
          <span className="avatar">{initials}</span>
          <div><b>{user?.full_name}</b><small>{user?.role} · {user?.worker_id}</small></div>
        </NavLink>
        {SAVER_MODE && <button className="side-logout side-fast" onClick={() => { setOpen(false); window.dispatchEvent(new Event('hearthline:fastsos')) }}>⚡ {t('fastSosOff')}</button>}
        <button className="side-logout" onClick={() => { signOut(); nav('/') }}>{t('logout')}</button>
      </aside>
      <div className="main">
        <header className="topbar">
          <div className="topbar-left"><h2 className="page-title">{title}</h2><HearthLine index={idx} count={items.length} routeKey={page} /></div>
          <div className="topbar-right">
            {at && <span className="updated hide-sm">{t('updatedAt')} {new Date(at).toLocaleTimeString(lang === 'ta' ? 'ta-IN' : 'en-IN', { hour: '2-digit', minute: '2-digit' })}</span>}
            <button className="btn btn-ghost btn-sm" title={t('refreshHint')} onClick={() => { clearData(); window.location.reload() }}>↻ {t('refresh')}</button>
            <button className="theme-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={t('themeLabel')} title={t('themeLabel')}>
              <span className={theme === 'dark' ? 'on' : ''}>☾ {t('themeDark')}</span>
              <span className={theme === 'light' ? 'on' : ''}>☀ {t('themeLight')}</span>
            </button>
            <LangToggle />
          </div>
        </header>
        <main className="content" key={page}><Outlet context={{ theme, setTheme }} /></main>
        <Sos />
        <nav className="tabbar" aria-label={t('menu')}>
          {(isAdmin ? [['dashboard', 'home'], ['tasks', 'tasks'], ['incidents', 'incidents']] : [['dashboard', 'home'], ['tasks', 'tasks'], ['residents', 'residents'], ['report', 'report']]).map(([k, l]) => (
            <NavLink key={k} to={`/app/${k}`} onClick={() => setOpen(false)} className={() => (page === k ? 'on' : '')}><Icon d={I[k === 'dashboard' ? 'home' : k]} /><span>{t(l)}</span></NavLink>
          ))}
          <button className="tb-sos" onClick={() => { setOpen(false); window.dispatchEvent(new Event(isAdmin ? 'hearthline:compose' : 'hearthline:sos')) }}><span>{isAdmin ? '📢' : 'SOS'}</span></button>
          {<button className={open ? 'on' : ''} onClick={() => { setOpen(o => !o); window.scrollTo(0, 0) }}><span style={{ fontSize: 20, lineHeight: 1 }}>☰</span><span>{t('menu')}</span></button>}
        </nav>
      </div>
    </div>
  )
}
