import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { initials, riskOf } from '../lib/risk'
import { api } from '../lib/api'
import { STAFF } from '../lib/config'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { loadTasks, isCancelled, isDone, isOpen, isOverdue, sortTasks, staffName } from '../lib/tasks'
import { ConfirmDelete, ErrorBox, Field, Loading, Modal, PageHead, Pill, Required, Toast, errText, today, localIso, fmtDate } from '../components/ui'

export function StatusPill({ status }) {
  const { t } = useLang()
  const s = (status || 'Pending').toLowerCase()
  if (s === 'completed') return <Pill kind="ok">{t('completed')}</Pill>
  if (s === 'in progress') return <Pill kind="info">{t('inProgress')}</Pill>
  if (s === 'cancelled') return <Pill kind="info">{t('stCancelled')}</Pill>
  return <Pill kind="warn">{t('pending')}</Pill>
}
const prKind = p => ({ high: 'bad', medium: 'warn', low: 'info' }[(p || '').toLowerCase()] || 'info')

// Quick templates: one tap fills the New task form.
export const TEMPLATES = [
  { k: 'med', title: 'Medication round', priority: 'High', time: '08:00' },
  { k: 'bp', title: 'Blood pressure check', priority: 'Medium', time: '09:00' },
  { k: 'sugar', title: 'Sugar check', priority: 'High', time: '07:30' },
  { k: 'walk', title: 'Assisted walk', priority: 'Low', time: '17:00' },
]
const MED = /medic|insulin|tablet|dose|pill|drug|injection|மருந்து/i
const noAllergy = v => !v || /^(none|nil|no|na|n\/a|-)$/i.test(String(v).trim())
const dueAt = x => new Date(`${x.due_date}T${(x.due_time || '23:59').slice(0, 5)}`)
const iso = d => localIso(d)

// "in 40 min", "2 h late", "tomorrow 11:00"
function countdown(x, now, t) {
  const mins = Math.round((dueAt(x) - now) / 60000)
  const a = Math.abs(mins)
  const span = a < 60 ? `${a} ${t('tk_min')}` : a < 1440 ? `${Math.floor(a / 60)} ${t('tk_h')}${a % 60 && a < 600 ? ` ${a % 60} ${t('tk_min')}` : ''}` : `${Math.floor(a / 1440)} ${t('tk_d')}`
  if (mins < 0) return { txt: `${span} ${t('tk_late')}`, kind: 'late' }
  if (mins <= 60) return { txt: `${t('tk_in')} ${span}`, kind: 'soon' }
  return { txt: `${t('tk_in')} ${span}`, kind: 'later' }
}

function slotOf(x, now) {
  if (isDone(x)) return 'done'
  if (isCancelled(x)) return 'cancelled'
  if (isOverdue(x)) return 'overdue'
  if (x.due_date !== iso(now)) return 'later'
  const h = Number((x.due_time || '23').slice(0, 2))
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'
}
const SLOTS = ['overdue', 'morning', 'afternoon', 'evening', 'later', 'done', 'cancelled']

export default function Tasks() {
  const { t } = useLang()
  const { user, isAdmin } = useAuth()
  const [worker, setWorker] = useState('')
  const list = useLoad(() => loadTasks(user, isAdmin, worker), [user?.worker_id, isAdmin, worker])
  const residents = useLoad(() => api.residents().catch(() => []), [])
  const [creating, setCreating] = useState(() => (isAdmin && (window.history.state?.usr?.open || window.history.state?.usr?.resident_id) ? {} : null))
  const [moving, setMoving] = useState(null)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busyId, setBusyId] = useState('')
  const [toast, setToast] = useState('')
  const [err, setErr] = useState(null)
  const [chip, setChip] = useState('today')
  const [q, setQ] = useState('')
  const [grouped, setGrouped] = useState(true)
  const [now, setNow] = useState(() => new Date())
  const [undo, setUndo] = useState(null) // { task, timer }
  const undoRef = useRef(null)

  useEffect(() => { const id = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(id) }, [])
  // If the page closes during the 5 s window, still save the change.
  useEffect(() => () => { const u = undoRef.current; if (u) { clearTimeout(u.timer); api.updateTask(u.task.task_id, 'Completed').catch(() => {}) } }, [])

  const flash = m => { setToast(m); setTimeout(() => setToast(''), 3000) }
  async function setStatus(task, status) {
    setBusyId(task.task_id); setErr(null)
    try { await api.updateTask(task.task_id, status); flash(t('taskUpdated')); list.reload() } catch (e) { setErr(e) } finally { setBusyId('') }
  }
  async function commit(u) {
    clearTimeout(u.timer); undoRef.current = null; setUndo(null)
    try { await api.updateTask(u.task.task_id, 'Completed'); list.reload() } catch (e) { setErr(e); list.reload() }
  }
  // Mark done waits 5 s before saving, so Undo needs no extra call.
  function markDone(task) {
    if (undoRef.current) commit(undoRef.current)
    const u = { task }
    u.timer = setTimeout(() => commit(u), 5000)
    undoRef.current = u; setUndo(u)
  }
  function undoDone() { const u = undoRef.current; if (!u) return; clearTimeout(u.timer); undoRef.current = null; setUndo(null) }

  const resMap = useMemo(() => Object.fromEntries((residents.data || []).map(r => [r.resident_id, r])), [residents.data])
  const all = useMemo(() => (list.data || []).map(x => undo?.task.task_id === x.task_id ? { ...x, status: 'Completed', _undo: true } : x), [list.data, undo])
  const todayIso = iso(now)
  const weekEnd = iso(new Date(now.getTime() + 6 * 864e5))
  const needle = q.trim().toLowerCase()
  const rows = sortTasks(all.filter(x => {
    if (chip !== 'all' && isCancelled(x)) return false
    if (chip === 'today' && !(x.due_date === todayIso || isOverdue(x))) return false
    if (chip === 'overdue' && !isOverdue(x)) return false
    if (chip === 'week' && !(x.due_date <= weekEnd && (x.due_date >= todayIso || isOverdue(x)))) return false
    if (chip === 'high' && ((x.priority || '').toLowerCase() !== 'high' || !isOpen(x))) return false
    if (!needle) return true
    return [x.task_title, x.description, x.task_id, x.resident_id, resMap[x.resident_id]?.full_name, staffName(x.assigned_worker_id)].some(v => String(v || '').toLowerCase().includes(needle))
  }))
  const live = all.filter(x => !isCancelled(x))
  const counts = {
    today: live.filter(x => x.due_date === todayIso || isOverdue(x)).length,
    overdue: all.filter(isOverdue).length,
    week: live.filter(x => x.due_date <= weekEnd && (x.due_date >= todayIso || isOverdue(x))).length,
    high: all.filter(x => (x.priority || '').toLowerCase() === 'high' && isOpen(x)).length,
    all: all.length,
  }
  // Today's pulse: progress ring + next task
  const todays = live.filter(x => x.due_date === todayIso)
  const doneToday = todays.filter(isDone).length
  const pct = todays.length ? Math.round((doneToday / todays.length) * 100) : 0
  const next = sortTasks(all.filter(x => isOpen(x) && !isOverdue(x)))[0]
  const groups = grouped ? SLOTS.map(s => [s, rows.filter(x => slotOf(x, now) === s)]).filter(([, l]) => l.length) : [['', rows]]

  const card = x => {
    const r = resMap[x.resident_id]
    const risk = r ? riskOf(r, all) : 'low'
    const done = isDone(x), off = isCancelled(x), closed = done || off, late = isOverdue(x)
    const cd = closed ? null : countdown(x, now, t)
    const allergy = !closed && MED.test(`${x.task_title} ${x.description}`) && r && !noAllergy(r.known_allergies) ? r.known_allergies : ''
    const pr = (x.priority || 'medium').toLowerCase()
    return (
      <article key={x.task_id} className={`tcard pr-${pr} ${closed ? 'done' : ''} ${late ? 'late' : ''} ${cd?.kind === 'soon' ? 'soon' : ''} ${x._undo ? 'just-done' : ''}`}>
        <div className="tc-time">
          <b>{(x.due_time || '').slice(0, 5) || '—'}</b>
          <small>{x.due_date === todayIso ? t('tk_today') : fmtDate(x.due_date)}</small>
        </div>
        <div className="tc-body">
          <div className="tc-top">
            <Link to={`/app/residents/${x.resident_id}`} className={`avatar risk-${risk}`} title={r?.full_name || x.resident_id}>{initials(r?.full_name || x.resident_id)}</Link>
            <div className="tc-head">
              <h3>{x.task_title || x.task_description || x.task_id}</h3>
              <span className="tc-who">{r?.full_name || x.resident_id} · {staffName(x.assigned_worker_id)}</span>
            </div>
            {cd && <span className={`tc-cd cd-${cd.kind}`}>{cd.txt}</span>}
            {off && <span className="tc-cd">{t('stCancelled')}</span>}
            {done && <span className="tc-cd cd-done">✓ {t('completed')}</span>}
          </div>
          {x.description && <p className="tc-desc">{x.description}</p>}
          {allergy && <div className="tc-allergy">⚠ {t('tk_allergy')}: <b>{allergy}</b> · {t('tk_allergyCheck')}</div>}
          <div className="tc-foot">
            <Pill kind={prKind(x.priority)}>{t(pr) || x.priority}</Pill>
            {!done && (x.status || '').toLowerCase() === 'in progress' && <Pill kind="info">{t('inProgress')}</Pill>}
            {x.reassignment_reason && <span className="tc-meta">{x.reassignment_reason}</span>}
            <span className="tc-meta">{x.task_id}</span>
            {(!closed || (isAdmin && !x._undo)) && (
              <div className="tc-acts">
                {!closed && (x.status || '').toLowerCase() !== 'in progress' && <button className="btn btn-soft btn-sm" disabled={busyId === x.task_id} onClick={() => setStatus(x, 'In Progress')}>{t('start')}</button>}
                {!closed && isAdmin && <button className="btn btn-ghost btn-sm" onClick={() => setMoving(x)}>{t('reassign')}</button>}
                {isAdmin && !x._undo && <button className="btn btn-ghost btn-sm" onClick={() => setEditing(x)} aria-label={`${t('edit')}: ${x.task_title || x.task_id}`}>{t('edit')}</button>}
                {isAdmin && !x._undo && <button className="btn btn-ghost btn-sm tc-del" onClick={() => setDeleting(x)} aria-label={`${t('delete')}: ${x.task_title || x.task_id}`}>{t('delete')}</button>}
              </div>
            )}
          </div>
        </div>
        {!closed && <button className="tc-tick" title={t('markDone')} aria-label={t('markDone')} disabled={busyId === x.task_id} onClick={() => markDone(x)}>✓<span>{t('markDone')}</span></button>}
        {done && <span className="tc-tick on" aria-hidden="true">✓</span>}
      </article>
    )
  }

  return (
    <div className="stack tasks-page">
      <PageHead title={t('tasks')}>
        {isAdmin && (
          <select className="search" value={worker} onChange={e => setWorker(e.target.value)} aria-label={t('showTasksFor')}>
            <option value="">{t('showTasksFor')}: {t('rf_all')}</option>
            {STAFF.map(s => <option key={s.id} value={s.id}>{s.name} ({s.id})</option>)}
          </select>
        )}
        {isAdmin && <button className="btn btn-primary" onClick={() => setCreating({})}>+ {t('addTask')}</button>}
      </PageHead>

      <section className="tpulse">
        <div className="tp-ring" style={{ '--p': pct }}><svg viewBox="0 0 42 42"><circle cx="21" cy="21" r="17" className="bg" /><circle cx="21" cy="21" r="17" pathLength="100" className="fg" /></svg><b>{pct}%</b></div>
        <div className="tp-stat"><b>{doneToday}/{todays.length}</b><small>{t('tk_doneToday')}</small></div>
        <div className={`tp-stat ${counts.overdue ? 'bad' : ''}`}><b>{counts.overdue}</b><small>{t('overdue')}</small></div>
        <div className="tp-next">
          <small>{t('tk_nextUp')}</small>
          {next ? <><b>{next.task_title || next.task_id}</b><span>{resMap[next.resident_id]?.full_name || next.resident_id} · {countdown(next, now, t).txt}</span></> : <b>{t('tk_nothingNext')}</b>}
        </div>
        <svg className="tp-beat" viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 22 H110 L122 22 L130 6 L140 36 L150 14 L158 22 H300" /></svg>
      </section>

      {isAdmin && <div className="tq">
        <span className="tq-label">{t('tk_quick')}</span>
        {TEMPLATES.map(x => <button key={x.k} className="tq-btn" onClick={() => setCreating({ tpl: x.k })}>{t('tpl_' + x.k)}</button>)}
      </div>}

      <div className="tfilters">
        <div className="seg">{['today', 'overdue', 'week', 'high', 'all'].map(k => <button key={k} className={chip === k ? 'on' : ''} onClick={() => setChip(k)}>{t('tf_' + k)} <em>{counts[k]}</em></button>)}</div>
        <input className="search" type="search" placeholder={t('tk_search')} value={q} onChange={e => setQ(e.target.value)} aria-label={t('tk_search')} />
        <label className="tgroup"><input type="checkbox" checked={grouped} onChange={e => setGrouped(e.target.checked)} /> {t('tk_group')}</label>
      </div>

      <Toast msg={toast} />
      <ErrorBox error={err} />
      {list.loading && !list.data ? <Loading /> : list.error ? <ErrorBox error={list.error} onRetry={list.reload} /> : rows.length === 0 ? <p className="empty panel">{needle || chip !== 'all' ? t('tk_noMatch') : t('noTasks')}</p> : (
        <div className="tgroups">
          {groups.map(([s, l]) => (
            <section key={s || 'all'} className={`tgroup-sec slot-${s}`}>
              {s && <h2 className="tslot">{t('slot_' + s)}<em>{l.length}</em><i /></h2>}
              <div className="tlist">{l.map(card)}</div>
            </section>
          ))}
        </div>
      )}

      {undo && (
        <div className="undo-bar" role="status">
          <span>✓ <b>{undo.task.task_title || undo.task.task_id}</b> {t('tk_markedDone')}</span>
          <button className="btn btn-sm" onClick={undoDone}>↶ {t('tk_undo')}</button>
          <i key={undo.task.task_id} className="undo-timer" />
        </div>
      )}
      {creating && <CreateTask tpl={creating.tpl} onClose={() => setCreating(null)} onDone={() => { setCreating(null); flash(t('taskAdded')); list.reload() }} />}
      {editing && <EditTask task={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); flash(t('taskUpdated')); list.reload() }} />}
      {deleting && <ConfirmDelete title={`${t('deleteTask')}: ${deleting.task_title || deleting.task_id}`} text={t('deleteTaskText')} onClose={() => setDeleting(null)}
        onYes={async () => { await api.deleteTask(deleting.task_id); setDeleting(null); flash(t('taskDeleted')); list.reload() }} />}
      {moving && <Reassign task={moving} onClose={() => setMoving(null)} onDone={() => { setMoving(null); flash(t('reassigned')); list.reload() }} />}
    </div>
  )
}

function CreateTask({ tpl, onClose, onDone }) {
  const { t } = useLang()
  const { user, isAdmin } = useAuth()
  const residents = useLoad(() => api.residents(), [])
  const [f, setF] = useState({ resident_id: window.history.state?.usr?.resident_id || '', task_title: '', description: '', priority: 'Medium', due_date: today(), due_time: '10:00', assigned_worker_id: isAdmin ? STAFF[0].id : user.worker_id })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const [picked, setPicked] = useState('')
  const applyTpl = k => { const x = TEMPLATES.find(y => y.k === k); if (!x) return; setPicked(k); setF(o => ({ ...o, task_title: t('tpl_' + k + '_title'), priority: x.priority, due_time: x.time })) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (tpl) applyTpl(tpl) }, [])
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr('')
    try { await api.addTask(f); onDone() } catch (ex) { setErr(errText(ex, t)) } finally { setBusy(false) }
  }
  return (
    <Modal title={t('addTask')} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <div className="tq wide">{TEMPLATES.map(x => <button type="button" key={x.k} className={`tq-btn ${picked === x.k ? 'on' : ''}`} onClick={() => applyTpl(x.k)}>{t('tpl_' + x.k)}</button>)}</div>
        <Required />
        <Field label={t('taskTitle')} wide req><input required minLength="3" value={f.task_title} onChange={set('task_title')} /></Field>
        <Field label={t('resident')} req>
          <select required value={f.resident_id} onChange={set('resident_id')}>
            <option value="">—</option>
            {(residents.data || []).map(r => <option key={r.resident_id} value={r.resident_id}>{r.full_name}</option>)}
          </select>
        </Field>
        <Field label={t('assignTo')} req>
          <select required value={f.assigned_worker_id} onChange={set('assigned_worker_id')}>
            {STAFF.map(s => <option key={s.id} value={s.id}>{s.name} ({s.id})</option>)}
          </select>
        </Field>
        <Field label={t('priority')} req><select required value={f.priority} onChange={set('priority')}><option value="High">{t('high')}</option><option value="Medium">{t('medium')}</option><option value="Low">{t('low')}</option></select></Field>
        <Field label={t('dueDate')} req><input type="date" required min={today()} value={f.due_date} onChange={set('due_date')} /></Field>
        <Field label={t('dueTime')} req><input type="time" required value={f.due_time} onChange={set('due_time')} /></Field>
        <Field label={t('description')} wide hint={t('optional')}><textarea rows="2" value={f.description} onChange={set('description')} /></Field>
        {err && <div className="alert alert-bad wide">{err}</div>}
        <div className="form-actions wide"><button type="button" className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button><button className="btn btn-primary" disabled={busy}>{busy ? t('saving') : t('save')}</button></div>
      </form>
    </Modal>
  )
}

// Admin only: change a task's details (saved straight to Supabase, 0 SNS credits).
function EditTask({ task, onClose, onDone }) {
  const { t } = useLang()
  const [f, setF] = useState({ task_title: task.task_title || '', description: task.description || '', priority: task.priority || 'Medium', due_date: task.due_date || today(), due_time: (task.due_time || '10:00').slice(0, 5) })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const set = k => e => setF({ ...f, [k]: e.target.value })
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr('')
    try { await api.editTask(task.task_id, { ...f, task_title: f.task_title.trim(), description: f.description.trim() }); onDone() } catch (ex) { setErr(errText(ex, t)); setBusy(false) }
  }
  return (
    <Modal title={`${t('editTask')}: ${task.task_id}`} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Required />
        <Field label={t('taskTitle')} wide req><input required minLength="3" value={f.task_title} onChange={set('task_title')} /></Field>
        <Field label={t('priority')} req><select required value={f.priority} onChange={set('priority')}><option value="High">{t('high')}</option><option value="Medium">{t('medium')}</option><option value="Low">{t('low')}</option></select></Field>
        <Field label={t('dueDate')} req><input type="date" required value={f.due_date} onChange={set('due_date')} /></Field>
        <Field label={t('dueTime')} req><input type="time" required value={f.due_time} onChange={set('due_time')} /></Field>
        <Field label={t('description')} wide hint={t('optional')}><textarea rows="2" value={f.description} onChange={set('description')} /></Field>
        <p className="muted small wide">{t('editTaskHint')}</p>
        {err && <div className="alert alert-bad wide">{err}</div>}
        <div className="form-actions wide"><button type="button" className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button><button className="btn btn-primary" disabled={busy}>{busy ? t('saving') : t('save')}</button></div>
      </form>
    </Modal>
  )
}

const REASON_EN = { leave: 'Caregiver on leave or sick', shift: 'Shift ended', load: 'Workload too high', skill: 'Needs a nurse or a specific skill', request: "Resident's request", emergency: 'Caregiver busy with an emergency' }
const REASONS = [...Object.keys(REASON_EN), 'other']

export function Reassign({ task, onClose, onDone }) {
  const { t } = useLang()
  const others = STAFF.filter(s => s.id !== task.assigned_worker_id)
  const [to, setTo] = useState(others[0]?.id || '')
  const [reason, setReason] = useState(REASONS[0])
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr('')
    // Saved in English so the record reads the same for everyone.
    const text = reason === 'other' ? (note.trim() ? `Other: ${note.trim()}` : 'Other') : REASON_EN[reason]
    try { await api.reassignTask(task.task_id, to, text); onDone() } catch (ex) { setErr(errText(ex, t)) } finally { setBusy(false) }
  }
  return (
    <Modal title={`${t('reassign')}: ${task.task_title || task.task_id}`} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label={t('newWorker')} wide req><select required value={to} onChange={e => setTo(e.target.value)}>{others.map(s => <option key={s.id} value={s.id}>{s.name} ({s.id})</option>)}</select></Field>
        <Field label={t('reason')} wide req><select required value={reason} onChange={e => setReason(e.target.value)}>{REASONS.map(k => <option key={k} value={k}>{t('rr_' + k)}</option>)}</select></Field>
        {reason === 'other' && <Field label={t('rr_note')} wide hint={t('optional')}><input value={note} maxLength="80" onChange={e => setNote(e.target.value)} /></Field>}
        {err && <div className="alert alert-bad wide">{err}</div>}
        <div className="form-actions wide"><button type="button" className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button><button className="btn btn-primary" disabled={busy}>{busy ? t('saving') : t('reassign')}</button></div>
      </form>
    </Modal>
  )
}
