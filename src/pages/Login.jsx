import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import LangToggle from '../components/LangToggle'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { errText } from '../components/ui'
import { setDemo, DEMO_USERS } from '../lib/demo' // DEMO

export default function Login() {
  const { t } = useLang()
  const { user, signIn } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  if (user) return <Navigate to="/app/dashboard" replace />

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setErr('')
    try {
      const u = await api.login(email.trim(), password)
      if (u?.worker_id) { signIn(u); nav('/app/dashboard') }
      else setErr(t('badLogin'))
    } catch (ex) {
      setErr(errText(ex, t))
    } finally { setBusy(false) }
  }

  return (
    <div className="login-page">
      <div className="login-top"><Link to="/"><Logo light /></Link><LangToggle dark /></div>
      <form className="login-card" onSubmit={submit}>
        <h1>{t('welcomeBack')}</h1>
        <p className="muted">{t('loginSub')}</p>
        <label className="field"><span>{t('email')}</span>
          <input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} />
        </label>
        <label className="field"><span>{t('password')}</span>
          <input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
        </label>
        {err && <div className="alert alert-bad" role="alert">{err}</div>}
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? t('signingIn') : t('signIn')}</button>
        <details className="demo">
          <summary>{t('demoAccounts')}</summary>
          <p>Admin: admin@carehub.com / admin123<br />Caregiver: anita@carehub.com / anita123</p>
        </details>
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
  )
}
