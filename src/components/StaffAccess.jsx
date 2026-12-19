import { useEffect, useState } from 'react'
import { invites } from '../lib/supa'
import { api } from '../lib/api'
import { useLang } from '../lib/i18n'
import { errText } from './ui'

const blank = { email: '', full_name: '', role: 'Caregiver', worker_id: '' }

// Admin only: invite staff by email. Only invited emails can create an account.
export default function StaffAccess() {
  const { t } = useLang()
  const [list, setList] = useState([])
  const [people, setPeople] = useState([])
  const [staff, setStaff] = useState([])
  const [f, setF] = useState(blank)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')
  const set = k => e => setF({ ...f, [k]: e.target.value })

  const load = () => Promise.all([invites.list(), invites.people()]).then(([a, b]) => { setList(a || []); setPeople(b || []) }).catch(e => setErr(errText(e, t)))
  useEffect(() => { load(); api.staff().then(s => setStaff(s || [])).catch(() => {}) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function add(e) {
    e.preventDefault(); setBusy(true); setErr(''); setOk('')
    try { await invites.add({ ...f, full_name: f.full_name.trim(), worker_id: f.worker_id || null }); setOk(t('inviteSent').replace('{email}', f.email.trim())); setF(blank); load() }
    catch (ex) { setErr(ex.status === 409 ? t('inviteExists') : errText(ex, t)) } finally { setBusy(false) }
  }
  async function remove(email) {
    setErr('')
    try { await invites.remove(email); load() } catch (ex) { setErr(errText(ex, t)) }
  }
  const joined = email => people.some(p => (p.email || '').toLowerCase() === email)

  return (
    <section className="panel set-card">
      <h2>{t('staffAccess')}</h2>
      <p className="muted small">{t('staffAccessHint')}</p>
      <form className="invite-form" onSubmit={add}>
        {f.role === 'Caregiver' && staff.length > 0 && (
          <select aria-label={t('linkStaff')} value={f.worker_id} onChange={e => { const w = staff.find(x => x.worker_id === e.target.value); setF({ ...f, worker_id: e.target.value, full_name: w ? w.full_name : f.full_name }) }}>
            <option value="">{t('linkStaff')}: {t('newPerson')}</option>
            {staff.map(w => <option key={w.worker_id} value={w.worker_id}>{w.worker_id} · {w.full_name}</option>)}
          </select>
        )}
        <input type="email" required placeholder={t('email')} value={f.email} onChange={set('email')} />
        <input required minLength="2" placeholder={t('fullName')} value={f.full_name} onChange={set('full_name')} />
        <select value={f.role} onChange={e => setF({ ...f, role: e.target.value, worker_id: '' })}><option value="Caregiver">Caregiver</option><option value="Admin">Admin</option></select>
        <button className="btn btn-primary" disabled={busy}>+ {t('invite')}</button>
      </form>
      {ok && <div className="alert alert-ok">{ok}</div>}
      {err && <div className="alert alert-bad">{err}</div>}
      <ul className="acct-list">
        {list.map(i => (
          <li key={i.email}>
            <span className="avatar">{(i.full_name || '?')[0].toUpperCase()}</span>
            <div><b>{i.full_name}</b><small>{i.email} · {i.role} · {i.worker_id}</small></div>
            <span className={`pill ${joined(i.email) ? 'pill-ok' : 'pill-warn'}`}>{joined(i.email) ? t('joined') : t('invited')}</span>
            {!joined(i.email) && <button className="btn btn-ghost btn-sm" onClick={() => remove(i.email)} aria-label={t('cancelInvite')}>✕</button>}
          </li>
        ))}
        {!list.length && <li className="muted">{t('noInvites')}</li>}
      </ul>
    </section>
  )
}
