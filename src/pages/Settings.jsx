import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { initials } from '../lib/risk'
import { PageHead } from '../components/ui'
import StaffAccess from '../components/StaffAccess'
import { getSound, setSound, testSound } from '../lib/siren'
import { isDemo, setDemo, DEMO_USERS } from '../lib/demo' // DEMO

export default function Settings() {
  const { t, lang, setLang } = useLang()
  const { user, signIn, signOut, accounts, forget, isAdmin } = useAuth()
  const { theme, setTheme } = useOutletContext()
  const nav = useNavigate()
  const [snd, setSnd] = useState(getSound)
  const upd = s => { setSnd(s); setSound(s) }

  // Accounts used on this device. In sample mode both sample accounts are always offered.
  const others = [...(isDemo() ? Object.values(DEMO_USERS) : []), ...accounts] // DEMO
    .filter((a, i, l) => a.worker_id !== user?.worker_id && l.findIndex(b => b.worker_id === a.worker_id) === i)
  const switchTo = a => { signIn(a); nav('/app/dashboard') }
  const addAccount = () => { setDemo(false); signOut(); nav('/login') } // DEMO: setDemo
  const logout = () => { setDemo(false); signOut(); nav('/') } // DEMO: setDemo

  const Seg = ({ value, options, onPick }) => (
    <div className="seg">{options.map(([k, l]) => <button key={k} className={value === k ? 'on' : ''} onClick={() => onPick(k)}>{l}</button>)}</div>
  )

  return (
    <div className="stack settings">
      <PageHead title={t('settings')} />

      <section className="panel set-card">
        <h2>{t('setProfile')}</h2>
        <div className="set-profile">
          <span className="avatar big">{initials(user?.full_name)}</span>
          <dl>
            <dt>{t('fullName')}</dt><dd>{user?.full_name || '—'}</dd>
            <dt>{t('setRole')}</dt><dd>{user?.role || '—'} · {user?.worker_id}</dd>
            <dt>{t('email')}</dt><dd>{user?.email || '—'}</dd>
          </dl>
        </div>
      </section>

      <section className="panel set-card">
        <h2>{t('setSwitch')}</h2>
        <p className="muted small">{t('setSwitchHint')}</p>
        <ul className="acct-list">
          {others.map(a => (
            <li key={a.worker_id}>
              <span className="avatar">{initials(a.full_name)}</span>
              <div><b>{a.full_name}</b><small>{a.role} · {a.worker_id}</small></div>
              <button className="btn btn-primary btn-sm" onClick={() => switchTo(a)}>{t('setSwitchBtn')}</button>
              {!isDemo() && <button className="btn btn-ghost btn-sm" onClick={() => forget(a.worker_id)} aria-label={t('setForget')}>✕</button>}
            </li>
          ))}
          {!others.length && <li className="muted">{t('setNoOthers')}</li>}
        </ul>
        <div className="set-row">
          <button className="btn btn-soft" onClick={addAccount}>+ {t('setAddAccount')}</button>
          <button className="btn btn-danger" onClick={logout}>⎋ {t('logout')}</button>
        </div>
      </section>

      {isAdmin && !isDemo() && <StaffAccess />}

      <section className="panel set-card">
        <h2>{t('setLook')}</h2>
        <div className="set-line"><span>{t('setLanguage')}</span><Seg value={lang} onPick={setLang} options={[['en', 'English'], ['ta', 'தமிழ்']]} /></div>
        <div className="set-line"><span>{t('themeLabel')}</span><Seg value={theme} onPick={setTheme} options={[['dark', `☾ ${t('themeDark')}`], ['light', `☀ ${t('themeLight')}`]]} /></div>
      </section>

      <section className="panel set-card">
        <h2>{t('setSounds')}</h2>
        <div className="set-line"><span>{t('setSoundOn')}</span><Seg value={snd.on ? 'on' : 'off'} onPick={k => upd({ ...snd, on: k === 'on' })} options={[['on', t('setOn')], ['off', t('setOff')]]} /></div>
        <div className="set-line"><span>{t('setVolume')} ({snd.vol}%)</span><input type="range" min="10" max="100" step="10" value={snd.vol} disabled={!snd.on} onChange={e => upd({ ...snd, vol: Number(e.target.value) })} /></div>
        <div className="set-row">
          <button className="btn btn-soft" disabled={!snd.on} onClick={() => testSound(true)}>🚨 {t('setTestEmergency')}</button>
          <button className="btn btn-soft" disabled={!snd.on} onClick={() => testSound(false)}>📢 {t('setTestAnnounce')}</button>
        </div>
        <p className="muted small">{t('setSoundHint')}</p>
      </section>

      <section className="panel set-card">
        <h2>{t('setAbout')}</h2>
        <p><b>Hearthline</b> · v1.0 ({t('setPrototype')})</p>
        <p className="muted small">{t('setAboutText')}</p>
      </section>
    </div>
  )
}
