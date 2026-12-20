import { useEffect, useRef, useState } from 'react'
import { useLang } from '../lib/i18n'
import { useAuth } from '../lib/auth'
import { api } from '../lib/api'
import { STAFF, SOS_POLL_MS, SOS_FAST_MS, SAVER_MODE } from '../lib/config'
import { startAlarm, stopSiren, unlockAudio } from '../lib/siren'
import { Modal } from './ui'

const TYPES = [['Medical', 'sosMedical', '✚'], ['Fall', 'sosFall', '⬇'], ['Breathing', 'sosBreathing', '≋'], ['Fire', 'sosFire', '🔥'], ['Missing', 'sosMissing', '?'], ['Other', 'sosOther', '•']]
const BTYPES = [['Emergency', 'bEmergency', '🚨'], ['Announcement', 'bAnnounce', '📢']]
// Emergencies get the siren; announcements get a soft chime so staff can tell them apart.
const isEmergency = a => a.kind === 'sos' || a.type === 'Emergency'

const hhmm = d => new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
const secs = (a, b) => Math.max(0, Math.round((new Date(b) - new Date(a)) / 1000))

// Two-way emergency alerts. Caregivers raise SOS to admins; admins alert chosen caregivers.
// Every screen checks for new alerts every few seconds and rings a siren until someone answers.
export default function Sos() {
  const { t } = useLang()
  const { user, isAdmin } = useAuth()
  const me = user?.worker_id || user?.email || 'me'
  const myName = user?.full_name || 'Staff'
  const [alerts, setAlerts] = useState([])
  const [compose, setCompose] = useState(false)
  const [openId, setOpenId] = useState(null)
  const [silenced, setSilenced] = useState(() => new Set())
  const title = useRef(document.title)

  useEffect(() => {
    const unlock = () => unlockAudio()
    window.addEventListener('pointerdown', unlock); window.addEventListener('keydown', unlock)
    return () => { window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock) }
  }, [])

  useEffect(() => { const open = () => setCompose(true); window.addEventListener('hearthline:sos', open); return () => window.removeEventListener('hearthline:sos', open) }, [])
  const [fast, setFast] = useState(() => localStorage.getItem('hearthline.fastSos') === '1')
  useEffect(() => { localStorage.setItem('hearthline.fastSos', fast ? '1' : '0') }, [fast])
  useEffect(() => {
    const f = () => setFast(v => !v), c = () => setCompose(true)
    window.addEventListener('hearthline:fastsos', f); window.addEventListener('hearthline:compose', c)
    return () => { window.removeEventListener('hearthline:fastsos', f); window.removeEventListener('hearthline:compose', c) }
  }, [])
  const refresh = () => api.alerts().then(setAlerts).catch(() => {})
  // Check for alerts only while this tab is visible (saves backend credits).
  useEffect(() => {
    const ms = fast ? SOS_FAST_MS : SOS_POLL_MS
    if (!ms) { refresh(); return } // credit saver: check once on sign-in / ↻ Refresh, no timer
    const tick = () => { if (document.visibilityState === 'visible') refresh() }
    tick()
    const id = setInterval(tick, ms)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [fast])

  const forMe = a => a.kind === 'broadcast' && (a.to_ids === 'all' || String(a.to_ids).split(',').map(s => s.trim()).includes(me))
  const answeredByMe = a => (a.replies || []).some(r => r.by_id === me)
  const active = alerts.filter(a => a.status !== 'resolved' && (
    isAdmin ? (a.kind === 'sos' || a.from_id === me) : (forMe(a) || (a.kind === 'sos' && a.from_id === me))))
  // Ringing: admins ring for unanswered SOS; caregivers ring for alerts sent to them they haven't answered.
  const ringing = active.filter(a => !silenced.has(a.alert_id) && (isAdmin ? a.kind === 'sos' && a.status === 'open' : forMe(a) && !answeredByMe(a)))
  const ring = ringing[0]

  useEffect(() => {
    if (!ring) { stopSiren(); document.title = title.current; return }
    const emergency = isEmergency(ring)
    startAlarm(emergency)
    let on = false
    const id = setInterval(() => { on = !on; document.title = on ? (emergency ? '🚨 SOS 🚨' : '📢 ' + ring.type) : title.current }, 700)
    return () => { clearInterval(id); document.title = title.current }
  }, [ring?.alert_id])
  useEffect(() => () => stopSiren(), [])

  async function respond(a, text, status) {
    setSilenced(s => new Set(s).add(a.alert_id)); stopSiren()
    try {
      if (text) await api.alertReply(a.alert_id, myName, me, text)
      if (status) await api.alertStatus(a.alert_id, status, myName)
    } catch { /* shown on next refresh */ }
    refresh()
  }

  const opened = alerts.find(a => a.alert_id === openId)
  return (
    <>
      {active.length > 0 && !ring && (
        <div className="alert-strip">
          {active.slice(0, 3).map(a => (
            <button key={a.alert_id} className={`astrip ${a.kind}`} onClick={() => setOpenId(a.alert_id)}>
              <b>{a.kind === 'sos' ? '🚨 SOS' : '📢'} {a.type}</b>
              <span>{a.location || a.message || ''}</span>
              <em>{a.status === 'open' ? t('aWaiting') : a.replies?.length ? `${a.replies.at(-1).by}: “${a.replies.at(-1).text}”` : t('aHandling')}</em>
            </button>
          ))}
        </div>
      )}

      {SAVER_MODE && (
        <button className={`fast-sos ${fast ? 'on' : ''}`} onClick={() => setFast(f => !f)} title={t('fastSosHint')}>
          ⚡ {fast ? t('fastSosOn') : t('fastSosOff')}
        </button>
      )}
      <button className="sos-btn" onClick={() => setCompose(true)} aria-label={t('sosTitle')}>
        <span className="sos-ring" /><b>{isAdmin ? '📢' : t('sos')}</b>
        {active.length > 0 && <i className="sos-count">{active.length}</i>}
      </button>

      {ring && <AlarmScreen a={ring} isAdmin={isAdmin} t={t} onRespond={respond} onOpen={() => { setSilenced(s => new Set(s).add(ring.alert_id)); setOpenId(ring.alert_id) }} />}
      {compose && <Compose isAdmin={isAdmin} me={me} myName={myName} t={t} onClose={() => setCompose(false)} onSent={a => { setCompose(false); refresh(); if (a?.alert_id) setOpenId(a.alert_id) }} />}
      {opened && <Thread a={opened} isAdmin={isAdmin} me={me} t={t} onClose={() => setOpenId(null)} onRespond={respond} />}
    </>
  )
}

function AlarmScreen({ a, isAdmin, t, onRespond, onOpen }) {
  const sos = a.kind === 'sos'
  return (
    <div className={`alarm ${isEmergency(a) ? '' : 'alarm-soft'}`} role="alertdialog" aria-live="assertive">
      <div className="alarm-card">
        <span className="alarm-ic">{sos ? '🚨' : a.type === 'Meeting' ? '👥' : '📢'}</span>
        <h1>{sos ? `SOS · ${a.type}` : a.type}</h1>
        <p className="alarm-big">{a.location || ''}{a.location && a.message ? ' · ' : ''}{a.message || ''}</p>
        <p>{t('aFrom')} <b>{a.from_name}</b> · {hhmm(a.created_at)}</p>
        <div className="alarm-actions">
          {isAdmin
            ? <button className="btn btn-lg alarm-go" onClick={() => onRespond(a, t('aOnMyWay'), 'handling')}>✋ {t('aHandleIt')}</button>
            : <button className="btn btn-lg alarm-go" onClick={() => onRespond(a, t('aSeen'))}>✓ {t('aAck')}</button>}
          <button className="btn btn-lg btn-outline-light" onClick={onOpen}>💬 {t('aReply')}</button>
        </div>
      </div>
    </div>
  )
}

function Compose({ isAdmin, me, myName, t, onClose, onSent }) {
  const [type, setType] = useState('')
  const [where, setWhere] = useState('')
  const [msg, setMsg] = useState('')
  const [to, setTo] = useState(() => STAFF.map(s => s.id))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const list = isAdmin ? BTYPES : TYPES
  async function send(e) {
    e.preventDefault(); setBusy(true); setErr('')
    if (isAdmin && !to.length) { setErr(t('aPickOne')); setBusy(false); return }
    try {
      const a = await api.alertCreate({ kind: isAdmin ? 'broadcast' : 'sos', type, location: where, message: msg, from_id: me, from_name: myName, to_ids: isAdmin ? to.join(',') : 'admin' })
      onSent(a)
    } catch { setErr(t('aFailed')) } finally { setBusy(false) }
  }
  return (
    <Modal title={isAdmin ? t('aSendTitle') : t('sosTitle')} onClose={onClose}>
      <form className="stack" onSubmit={send}>
        <p className="field-label">{isAdmin ? t('aKind') : t('sosType')} <i className="req">*</i></p>
        <div className="sos-types">
          {list.map(([k, l, ic]) => (
            <label key={k} className={`sos-type ${type === k ? 'on' : ''}`}>
              <input type="radio" name="sos" value={k} required checked={type === k} onChange={() => setType(k)} />
              <span className="sos-ic">{ic}</span>{t(l)}
            </label>
          ))}
        </div>
        <label className="field"><span>{isAdmin ? t('aWhereWhen') : t('sosWhere')} <em>({t('optional')})</em></span>
          <input value={where} onChange={e => setWhere(e.target.value)} placeholder={isAdmin ? 'Hall, 4 PM' : 'Room 12, garden…'} />
        </label>
        <label className="field"><span>{t('aMessage')} <em>({t('optional')})</em></span>
          <input value={msg} onChange={e => setMsg(e.target.value)} />
        </label>
        {isAdmin && (
          <div>
            <p className="field-label">{t('aSendTo')} <i className="req">*</i> <button type="button" className="link-btn" onClick={() => setTo(to.length === STAFF.length ? [] : STAFF.map(s => s.id))}>{to.length === STAFF.length ? t('aNone') : t('aAll')}</button></p>
            <div className="to-grid">
              {STAFF.map(s => (
                <label key={s.id} className={`to-chip ${to.includes(s.id) ? 'on' : ''}`}>
                  <input type="checkbox" checked={to.includes(s.id)} onChange={() => setTo(to.includes(s.id) ? to.filter(x => x !== s.id) : [...to, s.id])} />{s.name}
                </label>
              ))}
            </div>
          </div>
        )}
        {err && <p className="err">{err}</p>}
        <button className="btn btn-danger btn-lg btn-block" disabled={busy}>{busy ? '…' : isAdmin ? t('aSendNow') : t('sosSend')}</button>
      </form>
    </Modal>
  )
}

function Thread({ a, isAdmin, me, t, onClose, onRespond }) {
  const [text, setText] = useState('')
  const name = id => STAFF.find(s => s.id === id)?.name || id
  return (
    <Modal title={`${a.kind === 'sos' ? '🚨 SOS' : '📢'} ${a.type}`} onClose={onClose}>
      <div className="stack">
        <p><b>{a.from_name}</b> · {hhmm(a.created_at)}{a.location ? ` · ${a.location}` : ''}</p>
        {a.message && <p className="thread-msg">{a.message}</p>}
        {a.kind === 'broadcast' && <p className="muted small">{t('aSentTo')}: {String(a.to_ids).split(',').map(name).join(', ')}</p>}
        <p className={`pill pill-${a.status === 'open' ? 'bad' : a.status === 'resolved' ? 'ok' : 'warn'}`}>{a.status === 'open' ? t('aWaiting') : a.status === 'resolved' ? t('aResolved') : t('aHandling')}{a.responded_at && a.kind === 'sos' ? ` · ${t('aRespondedIn')} ${secs(a.created_at, a.responded_at)}s` : ''}</p>
        <ul className="replies">
          {(a.replies || []).map((r, i) => <li key={i} className={r.by_id === me ? 'mine' : ''}><b>{r.by}</b> {r.text}<small>{hhmm(r.at)}</small></li>)}
          {!a.replies?.length && <li className="muted">{t('aNoReplies')}</li>}
        </ul>
        {a.status !== 'resolved' && (
          <form className="reply-row" onSubmit={e => { e.preventDefault(); if (text.trim()) { onRespond(a, text.trim(), isAdmin && a.kind === 'sos' && a.status === 'open' ? 'handling' : null); setText('') } }}>
            <input value={text} onChange={e => setText(e.target.value)} placeholder={t('aTypeReply')} />
            <button className="btn btn-primary">{t('aSend')}</button>
          </form>
        )}
        {a.status !== 'resolved' && (isAdmin || a.from_id === me) && <button className="btn btn-soft" onClick={() => onRespond(a, null, 'resolved')}>✓ {t('aMarkResolved')}</button>}
      </div>
    </Modal>
  )
}
