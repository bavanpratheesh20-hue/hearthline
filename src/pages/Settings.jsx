import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useLang, LANGS } from '../lib/i18n'
import { useTextSize } from '../lib/textSize'
import { initials } from '../lib/risk'
import { PageHead } from '../components/ui'
import StaffAccess from '../components/StaffAccess'
import { getSound, setSound, testSound } from '../lib/siren'

export default function Settings() {
  const { t, lang, setLang } = useLang()
  const { user, signOut, accounts, forget, isAdmin } = useAuth()
  const { theme, setTheme } = useOutletContext()
  const nav = useNavigate()
  const [snd, setSnd] = useState(getSound)
  const [size, setSize] = useTextSize()
  const upd = s => { setSnd(s); setSound(s) }

  // Accounts used on this device. In sample mode both sample accounts are always offered.
  const others = [...accounts]
    .filter((a, i, l) => a.worker_id !== user?.worker_id && l.findIndex(b => b.worker_id === a.worker_id) === i)
  // Switching always asks for that account's password.
  const switchTo = a => { signOut(); nav('/login', { state: { email: a.email || '' } }) }
  const addAccount = () => { signOut(); nav('/login') }
  const logout = () => { signOut(); nav('/') }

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
              {<button className="btn btn-ghost btn-sm" onClick={() => forget(a.worker_id)} aria-label={t('setForget')}>✕</button>}
            </li>
          ))}
          {!others.length && <li className="muted">{t('setNoOthers')}</li>}
        </ul>
        <div className="set-row">
          <button className="btn btn-soft" onClick={addAccount}>+ {t('setAddAccount')}</button>
          <button className="btn btn-danger" onClick={logout}>{t('logout')}</button>
        </div>
      </section>

      {isAdmin && <StaffAccess />}

      <section className="panel set-card">
        <h2>{t('setLook')}</h2>
        <div className="set-line"><span>{t('setLanguage')}</span><Seg value={lang} onPick={setLang} options={LANGS.map(([k, name]) => [k, name])} /></div>
        <div className="set-line"><span>{t('textSize')}<small className="muted small" style={{ display: 'block', fontWeight: 400 }}>{t('textSizeHint')}</small></span><Seg value={size} onPick={setSize} options={[['sm', 0.85, 'tsSmall'], ['md', 1, 'tsNormal'], ['lg', 1.12, 'tsLarge'], ['xl', 1.25, 'tsXl']].map(([k, em, key]) => [k, <span key={k} style={{ fontSize: `${em}em` }}>{t(key)}</span>])} /></div>
        <div className="set-line"><span>{t('themeLabel')}</span><Seg value={theme} onPick={setTheme} options={[['dark', `☾ ${t('themeDark')}`], ['light', `☀ ${t('themeLight')}`]]} /></div>
      </section>

      <section className="panel set-card">
        <h2>{t('setSounds')}</h2>
        <div className="set-line"><span>{t('setSoundOn')}</span><Seg value={snd.on ? 'on' : 'off'} onPick={k => upd({ ...snd, on: k === 'on' })} options={[['on', t('setOn')], ['off', t('setOff')]]} /></div>
        <div className="set-line"><span>{t('setVolume')} ({snd.vol}%)</span><input type="range" style={{ '--v': `${(snd.vol - 10) / 0.9}%` }} aria-label={t('setVolume')} min="10" max="100" step="10" value={snd.vol} disabled={!snd.on} onChange={e => upd({ ...snd, vol: Number(e.target.value) })} /></div>
        <div className="set-row">
          <button className="btn btn-soft" disabled={!snd.on} onClick={() => testSound(true)}>{t('setTestEmergency')}</button>
          <button className="btn btn-soft" disabled={!snd.on} onClick={() => testSound(false)}>{t('setTestAnnounce')}</button>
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
