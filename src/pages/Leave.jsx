import { useEffect, useState } from 'react'
import { leave } from '../lib/supa'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { ErrorBox, Field, Loading, Modal, Pill, Toast, errText, fmtDate, today } from '../components/ui'

// Leave and short permission requests. Straight to Supabase (0 SNS credits).
// Caregivers: apply + see their own. Admins: approve / reject everyone's.
const KINDS = [['Leave', 'lvLeave'], ['Sick leave', 'lvSick'], ['Permission', 'lvPermission']]
const ST = { Pending: ['lvPending', 'warn'], Approved: ['lvApproved', 'ok'], Rejected: ['lvRejected', 'bad'] }
const days = r => Math.round((new Date(r.to_date) - new Date(r.from_date)) / 864e5) + 1
const hm = v => (v || '').slice(0, 5)
export const leaveChanged = () => window.dispatchEvent(new Event('hearthline:leave'))

export default function Leave() {
  const { isAdmin } = useAuth()
  const { t } = useLang()
  const [rows, setRows] = useState(null)
  const [err, setErr] = useState(null)
  const [msg, setMsg] = useState('')
  const [fst, setFst] = useState('Pending')
  const load = () => { setErr(null); leave.list().then(r => setRows(r || [])).catch(e => { setErr(e); setRows([]) }) }
  useEffect(load, [])
  const flash = m => { setMsg(m); setTimeout(() => setMsg(''), 2600) }
  const done = m => { flash(m); load(); leaveChanged() }

  if (rows === null) return <Loading />
  const shown = isAdmin && fst ? rows.filter(r => r.status === fst) : rows
  return (
    <div className="leave-page">
      <p className="muted lv-sub">{t(isAdmin ? 'lvAdminSub' : 'lvSub')}</p>
      <ErrorBox error={err} onRetry={load} />
      {!isAdmin && <ApplyForm onDone={() => done(t('lvSent'))} />}
      {isAdmin && (
        <div className="mini-stats">
          {Object.entries(ST).map(([s, [k, kind]]) => (
            <button key={s} className={`mini-stat ${kind} ${fst === s ? 'on' : ''}`} onClick={() => setFst(fst === s ? '' : s)}>
              <b>{rows.filter(r => r.status === s).length}</b><small>{t(k)}</small>
            </button>
          ))}
          <button className={`mini-stat ${fst === '' ? 'on' : ''}`} onClick={() => setFst('')}><b>{rows.length}</b><small>{t('tf_all')}</small></button>
        </div>
      )}
      {!isAdmin && <h2 className="lv-h">{t('lvMine')}</h2>}
      {shown.length === 0 ? <p className="panel empty">{t(isAdmin ? 'lvNoneAdmin' : 'lvNone')}</p> : (
        <ul className="rec-list">
          {shown.map((r, i) => <Row key={r.id} r={r} i={i} isAdmin={isAdmin} onDone={done} />)}
        </ul>
      )}
      <Toast msg={msg} />
    </div>
  )
}

function Row({ r, i, isAdmin, onDone }) {
  const { t } = useLang()
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const [err, setErr] = useState('')
  const [open, setOpen] = useState(false)
  const [k, kind] = ST[r.status] || ST.Pending
  const kindKey = (KINDS.find(x => x[0] === r.kind) || KINDS[0])[1]
  const go = async (fn, m) => { setBusy(true); setErr(''); try { await fn(); onDone(m) } catch (e) { setErr(errText(e, t)); setBusy(false) } }
  const when = r.kind === 'Permission'
    ? `${fmtDate(r.from_date)} · ${hm(r.from_time)}–${hm(r.to_time)}`
    : r.from_date === r.to_date ? fmtDate(r.from_date) : `${fmtDate(r.from_date)} → ${fmtDate(r.to_date)} · ${days(r)} ${t('lvDays')}`
  return (
    <li className={`rec panel rise lv-rec lv-click lv-${r.status.toLowerCase()}`} style={{ '--i': Math.min(i, 10) }} onClick={e => { if (!e.target.closest('button, input')) setOpen(true) }} tabIndex="0" onKeyDown={e => e.key === 'Enter' && e.target === e.currentTarget && setOpen(true)}>
      <div className="lv-date"><b>{new Date(r.from_date).getDate()}</b><small>{new Date(r.from_date).toLocaleString('en-IN', { month: 'short' })}</small></div>
      <div className="rec-main">
        <div className="rec-top">{isAdmin && <b>{r.full_name || r.worker_id}</b>}<span className="lv-kind">{t(kindKey)}</span><Pill kind={kind}>{t(k)}</Pill></div>
        <p>{when}</p>
        <small className="muted">{r.decided_by && r.status !== 'Pending' ? `${t(k)} ${t('byWord')} ${r.decided_by} · ` : ''}{t('lvTapView')}</small>
        {rejecting && <input className="lv-note" autoFocus placeholder={t('lvNote')} value={note} onChange={e => setNote(e.target.value)} />}
        {err && <div className="alert alert-bad">{err}</div>}
      </div>
      <div className="rec-acts">
        {isAdmin && r.status === 'Pending' && !rejecting && <>
          <button className="btn btn-ok btn-sm" disabled={busy} onClick={() => go(() => leave.decide(r.id, 'Approved'), t('lvApprovedMsg'))}>✓ {t('approve')}</button>
          <button className="btn btn-bad btn-sm" disabled={busy} onClick={() => setRejecting(true)}>✕ {t('reject')}</button>
        </>}
        {isAdmin && rejecting && <>
          <button className="btn btn-bad btn-sm" disabled={busy} onClick={() => go(() => leave.decide(r.id, 'Rejected', note.trim()), t('lvRejectedMsg'))}>✕ {t('reject')}</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setRejecting(false)}>{t('cancel')}</button>
        </>}
        {isAdmin && r.status !== 'Pending' && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => go(() => leave.decide(r.id, 'Pending'), t('saved'))}>↺ {t('undoDecision')}</button>}
        {!isAdmin && r.status === 'Pending' && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => go(() => leave.withdraw(r.id), t('lvWithdrawn'))}>{t('lvWithdraw')}</button>}
      </div>
      {open && (
        <Modal title={`${t(kindKey)} · ${r.full_name || r.worker_id}`} onClose={() => setOpen(false)}>
          <dl className="lv-detail">
            <dt>{t('lvWho')}</dt><dd>{r.full_name} ({r.worker_id})</dd>
            <dt>{t('lvWhen')}</dt><dd>{when}</dd>
            <dt>{t('lvReason')}</dt><dd>{r.reason}</dd>
            <dt>{t('lvStatus')}</dt><dd><Pill kind={kind}>{t(k)}</Pill>{r.decided_by && r.status !== 'Pending' ? ` ${t('byWord')} ${r.decided_by}` : ''}</dd>
            {r.admin_note && <><dt>{t('lvNoteShort')}</dt><dd>{r.admin_note}</dd></>}
            <dt>{t('lvAsked')}</dt><dd>{r.created_at ? new Date(r.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : ''}</dd>
          </dl>
          <div className="form-actions"><button className="btn btn-ghost" onClick={() => setOpen(false)}>{t('close')}</button></div>
        </Modal>
      )}
    </li>
  )
}

function ApplyForm({ onDone }) {
  const { t } = useLang()
  const blank = { kind: 'Leave', from_date: today(), to_date: today(), from_time: '', to_time: '', reason: '' }
  const [f, setF] = useState(blank)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [tried, setTried] = useState(false)
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const perm = f.kind === 'Permission'
  async function send(e) {
    e.preventDefault(); setTried(true)
    if (!e.currentTarget.checkValidity()) return
    if (!perm && f.to_date < f.from_date) return setErr(t('lvBadDates'))
    if (perm && f.to_time <= f.from_time) return setErr(t('lvBadTimes'))
    setBusy(true); setErr('')
    try {
      await leave.add({ kind: f.kind, from_date: f.from_date, to_date: perm ? f.from_date : f.to_date, from_time: perm ? f.from_time : null, to_time: perm ? f.to_time : null, reason: f.reason.trim() })
      setF(blank); setTried(false); onDone()
    } catch (ex) { setErr(errText(ex, t)) } finally { setBusy(false) }
  }
  return (
    <form className={`panel form lv-form rise ${tried ? 'tried' : ''}`} noValidate onSubmit={send}>
      <h2 className="wide">{t('lvApply')}</h2>
      <div className="wide lv-kinds" role="radiogroup" aria-label={t('lvType')}>
        {KINDS.map(([v, k]) => <button type="button" key={v} role="radio" aria-checked={f.kind === v} className={`lv-kindbtn ${f.kind === v ? 'on' : ''}`} onClick={() => setF({ ...f, kind: v })}>{t(k)}</button>)}
      </div>
      {perm ? <>
        <Field label={t('lvDate')} req wide><input type="date" required min={today()} value={f.from_date} onChange={set('from_date')} /></Field>
        <Field label={t('lvFromTime')} req><input type="time" required value={f.from_time} onChange={set('from_time')} /></Field>
        <Field label={t('lvToTime')} req><input type="time" required value={f.to_time} onChange={set('to_time')} /></Field>
      </> : <>
        <Field label={t('lvFrom')} req><input type="date" required min={today()} value={f.from_date} onChange={e => setF({ ...f, from_date: e.target.value, to_date: f.to_date < e.target.value ? e.target.value : f.to_date })} /></Field>
        <Field label={t('lvTo')} req><input type="date" required min={f.from_date} value={f.to_date} onChange={set('to_date')} /></Field>
      </>}
      <Field label={t('lvReason')} req wide><textarea rows="2" required minLength="3" placeholder={t('lvReasonPh')} value={f.reason} onChange={set('reason')} /></Field>
      {err && <div className="alert alert-bad wide">{err}</div>}
      <div className="form-actions wide"><button className="btn btn-primary" disabled={busy}>{busy ? t('saving') : t('lvSend')}</button></div>
    </form>
  )
}
