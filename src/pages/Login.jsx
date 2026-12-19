import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import LangToggle from '../components/LangToggle'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { errText } from '../components/ui'
import { signUpEmail } from '../lib/supa'
import { setDemo, DEMO_USERS } from '../lib/demo' // DEMO

export default function Login() {
  const { t } = useLang()
  const { user, signIn } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [mode, setMode] = useState('in') // 'in' = sign in, 'up' = create account
  const [info, setInfo] = useState('')
  if (user) return <Navigate to="/app/dashboard" replace />

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setErr(''); setInfo('')
    try {
      if (mode === 'up') {
        const r = await signUpEmail(email.trim(), password)
        if (r.user) { signIn(r.user); nav('/app/dashboard') } else { setInfo(t('checkEmail')); setMode('in') }
        return
      }
      const u = await api.login(email.trim(), password)
      if (u?.worker_id) { signIn(u); nav('/app/dashboard') }
      else setErr(t('badLogin'))
    } catch (ex) {
      setErr(errText(ex, t))
    } finally { setBusy(false) }
  }

  return (
    <div className="login-page split-login">
      <aside className="login-art" aria-hidden="true">
        <Link to="/" className="la-logo"><Logo light /></Link>
        <div className="la-center">
          <svg viewBox="0 0 64 64" className="la-mark">
            <path className="la-house" d="M4 54H14V31L32 14L50 31V54H60" fill="none" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <path className="la-heart" d="M32 50.5c-6.4-4.2-10-7.6-10-11.4a5 5 0 0 1 10-1.6a5 5 0 0 1 10 1.6c0 3.8-3.6 7.2-10 11.4z" />
          </svg>
          <h2>{t('loginArtTitle')}</h2>
          <p>{t('tagline')}</p>
        </div>
        <svg viewBox="0 0 600 80" preserveAspectRatio="none" className="la-beat"><path d="M0 40H210l18-26 20 52 18-40 14 14H600" /></svg>
        <ul className="la-points"><li>✓ {t('trust1')}</li><li>✓ {t('trust2')}</li><li>✓ {t('trust3')}</li></ul>
      </aside>
      <div className="login-side">
      <div className="login-top"><Link to="/" className="lt-logo"><Logo light /></Link><LangToggle dark /></div>
      <form className="login-card" onSubmit={submit}>
        <h1>{mode === 'up' ? t('createAccount') : t('welcomeBack')}</h1>
        <p className="muted">{mode === 'up' ? t('createSub') : t('loginSub')}</p>
        <label className="field"><span>{t('email')}</span>
          <input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} />
        </label>
        <label className="field"><span>{t('password')}</span>
          <input type="password" autoComplete={mode === 'up' ? 'new-password' : 'current-password'} minLength={mode === 'up' ? 8 : undefined} required value={password} onChange={e => setPassword(e.target.value)} />
        </label>
        {mode === 'up' && <p className="muted small">{t('pwHint')}</p>}
        {info && <div className="alert alert-ok" role="status">{info}</div>}
        {err && <div className="alert alert-bad" role="alert">{err}</div>}
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? t('signingIn') : mode === 'up' ? t('createAccount') : t('signIn')}</button>
        <button type="button" className="btn btn-ghost btn-block" onClick={() => { setMode(mode === 'up' ? 'in' : 'up'); setErr(''); setInfo('') }}>{mode === 'up' ? t('haveAccount') : t('firstTime')}</button>
        {/* DEMO: sample data mode, remove before the presentation */}
        <div className="demo-entry">
          <p>{t('sampleTitle')}</p>
          <div>
            <button type="button" className="btn btn-soft" onClick={() => { setDemo(true); signIn(DEMO_USERS.admin); nav('/app/dashboard') }}>{t('sampleAdmin')}</button>
            <button type="button" className="btn btn-soft" onClick={() => { setDemo(true); signIn(DEMO_USERS.caregiver); nav('/app/dashboard') }}>{t('sampleCare')}</button>
          </div>
        </div>
        <Link className="back" to="/">{t('backHome')}</Link>
      </form>
      </div>
    </div>
  )
}
