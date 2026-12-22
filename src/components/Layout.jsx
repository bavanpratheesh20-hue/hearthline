import { clearData, dataAt } from '../lib/api'
import { SAVER_MODE } from '../lib/config'
import { Suspense, useEffect, useState } from 'react'
import { Loading } from './ui'
import { loadStaff } from '../lib/tasks'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Logo from './Logo'
import LangToggle from './LangToggle'
import HearthLine from './HearthLine'
import Sos from './Sos'
import Icon from './Icon'
import Bell from './Bell'
import { useTheme } from '../lib/theme'
import { initials as toInitials } from '../lib/risk'
import { useAuth } from '../lib/auth'
import { useLang, locale } from '../lib/i18n'
import { leave } from '../lib/supa'

export default function Layout() {
  const { user, isAdmin, signOut } = useAuth()
  const { t, lang } = useLang()
  const nav = useNavigate()
  const loc = useLocation()
  const [open, setOpen] = useState(false)
  const [theme, setTheme] = useTheme()
  const [, setStaffReady] = useState(0)
  const [fast, setFast] = useState(() => localStorage.getItem('hearthline.fastSos') === '1')
  useEffect(() => { const f = () => setFast(v => !v); window.addEventListener('hearthline:fastsos', f); return () => window.removeEventListener('hearthline:fastsos', f) }, [])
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
          <button className="menu-btn" onClick={() => setOpen(o => !o)} aria-label="Menu"><Icon k="menu" /></button>
        </div>
        <nav onClick={() => setOpen(false)}>
          {items.map(k => (
            <NavLink key={k} to={`/app/${k}`} className={({ isActive }) => (isActive ? 'on' : '')}>
              <Icon k={k} /><span>{t(k)}</span>{k === 'leave' && pend > 0 && <em className="nav-badge" aria-label={`${pend} ${t('lvPending')}`}>{pend}</em>}
            </NavLink>
          ))}
        </nav>
        <NavLink to="/app/settings" className="side-user" onClick={() => setOpen(false)} title={t('settings')}>
          <span className="avatar">{initials}</span>
          <div><b>{user?.full_name}</b><small>{user?.role} · {user?.worker_id}</small></div>
        </NavLink>
        {SAVER_MODE && <button className={`side-logout side-fast ${fast ? 'on' : ''}`} onClick={() => window.dispatchEvent(new Event('hearthline:fastsos'))} title={t('fastSosHint')} aria-pressed={fast}>{fast ? t('fastSosOn') : t('fastSosOff')}</button>}
        <button className="side-logout" onClick={() => { signOut(); nav('/') }}>{t('logout')}</button>
      </aside>
      <div className="main">
        <header className="topbar">
          <div className="topbar-left"><h2 className="page-title">{title}</h2><HearthLine index={idx} count={items.length} routeKey={page} /></div>
          <div className="topbar-right">
            {at && <span className="updated hide-sm">{t('updatedAt')} {new Date(at).toLocaleString(locale(lang), { hour: '2-digit', minute: '2-digit', ...(new Date(at).toDateString() !== new Date().toDateString() ? { day: 'numeric', month: 'short' } : {}) })}</span>}
            <button className="btn btn-ghost btn-sm" title={t('refreshHint')} aria-label={t('refresh')} onClick={() => { clearData(); window.location.reload() }}><span aria-hidden="true">↻</span><span className="hide-ph"> {t('refresh')}</span></button>
            <Bell />
            <button className="theme-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={t('themeLabel')} title={t('themeLabel')}>
              <span className={theme === 'dark' ? 'on' : ''}>☾ {t('themeDark')}</span>
              <span className={theme === 'light' ? 'on' : ''}>☀ {t('themeLight')}</span>
            </button>
            <LangToggle />
          </div>
        </header>
        <main className="content" key={page}><Suspense fallback={<Loading />}><Outlet context={{ theme, setTheme }} /></Suspense></main>
        <Sos />
        <nav className="tabbar" aria-label={t('menu')}>
          {(isAdmin ? [['dashboard', 'home'], ['tasks', 'tasks'], ['incidents', 'incidents']] : [['dashboard', 'home'], ['tasks', 'tasks'], ['residents', 'residents'], ['report', 'report']]).map(([k, l]) => (
            <NavLink key={k} to={`/app/${k}`} onClick={() => setOpen(false)} className={() => (page === k ? 'on' : '')}><Icon k={k === 'dashboard' ? 'home' : k} /><span>{t(l)}</span></NavLink>
          ))}
          <button className="tb-sos" onClick={() => { setOpen(false); window.dispatchEvent(new Event(isAdmin ? 'hearthline:compose' : 'hearthline:sos')) }}><span>{isAdmin ? <Icon k="megaphone" size={24} /> : 'SOS'}</span></button>
          {<button className={open ? 'on' : ''} onClick={() => { setOpen(o => !o); window.scrollTo(0, 0) }}><Icon k="menu" /><span>{t('menu')}</span></button>}
        </nav>
      </div>
    </div>
  )
}
