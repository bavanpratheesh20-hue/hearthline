import { useState } from 'react'
import { api } from '../lib/api'
import { STAFF } from '../lib/config'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { loadTasks, isDone, isOverdue, sortTasks, staffName } from '../lib/tasks'
import { ErrorBox, Field, Loading, Modal, PageHead, Pill, Required, Toast, errText, today } from '../components/ui'

export function StatusPill({ status }) {
  const { t } = useLang()
  const s = (status || 'Pending').toLowerCase()
  if (s === 'completed') return <Pill kind="ok">{t('completed')}</Pill>
  if (s === 'in progress') return <Pill kind="info">{t('inProgress')}</Pill>
  return <Pill kind="warn">{t('pending')}</Pill>
}
const prKind = p => ({ high: 'bad', medium: 'warn', low: 'info' }[(p || '').toLowerCase()] || 'info')

export default function Tasks() {
  const { t } = useLang()
  const { user, isAdmin } = useAuth()
  const [worker, setWorker] = useState('')
  const list = useLoad(() => loadTasks(user, isAdmin, worker), [user?.worker_id, isAdmin, worker])
  const [creating, setCreating] = useState(false)
  const [moving, setMoving] = useState(null)
  const [busyId, setBusyId] = useState('')
  const [toast, setToast] = useState('')
  const [err, setErr] = useState(null)

  const flash = m => { setToast(m); setTimeout(() => setToast(''), 3000) }
  async function setStatus(task, status) {
    setBusyId(task.task_id); setErr(null)
    try { await api.updateTask(task.task_id, status); flash(t('taskUpdated')); list.reload() } catch (e) { setErr(e) } finally { setBusyId('') }
  }

  const rows = sortTasks(list.data || [])
  return (
    <div className="stack">
      <PageHead title={t('tasks')}>
        {isAdmin && (
          <select className="search" value={worker} onChange={e => setWorker(e.target.value)} aria-label={t('showTasksFor')}>
            <option value="">{t('showTasksFor')}: all</option>
            {STAFF.map(s => <option key={s.id} value={s.id}>{s.name} ({s.id})</option>)}
          </select>
        )}
        <button className="btn btn-primary" onClick={() => setCreating(true)}>+ {t('addTask')}</button>
      </PageHead>
      <Toast msg={toast} />
      <ErrorBox error={err} />
      {list.loading ? <Loading /> : list.error ? <ErrorBox error={list.error} onRetry={list.reload} /> : rows.length === 0 ? <p className="empty panel">{t('noTasks')}</p> : (
        <div className="task-list">
          {rows.map(x => (
            <div key={x.task_id} className={`task ${isDone(x) ? 'done' : ''} ${isOverdue(x) ? 'late' : ''}`}>
              <div className="task-main">
                <div className="task-title"><b>{x.task_title || x.task_description || x.task_id}</b><Pill kind={prKind(x.priority)}>{x.priority}</Pill></div>
                {x.description && <p>{x.description}</p>}
                <small>
                  {t('due')}: {x.due_date} {x.due_time?.slice(0, 5)} · {staffName(x.assigned_worker_id)} · {x.resident_id} · {x.task_id}
                  {x.reassignment_reason && <> · ↪ {x.reassignment_reason}</>}
                </small>
              </div>
              <div className="task-side">
                {isOverdue(x) ? <Pill kind="bad">{t('overdue')}</Pill> : <StatusPill status={x.status} />}
                {!isDone(x) && (
                  <div className="task-btns">
                    {(x.status || '').toLowerCase() !== 'in progress' && <button className="btn btn-soft btn-sm" disabled={busyId === x.task_id} onClick={() => setStatus(x, 'In Progress')}>{t('start')}</button>}
                    <button className="btn btn-primary btn-sm" disabled={busyId === x.task_id} onClick={() => setStatus(x, 'Completed')}>✓ {t('markDone')}</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => setMoving(x)}>{t('reassign')}</button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {creating && <CreateTask onClose={() => setCreating(false)} onDone={() => { setCreating(false); flash(t('taskAdded')); list.reload() }} />}
      {moving && <Reassign task={moving} onClose={() => setMoving(null)} onDone={() => { setMoving(null); flash(t('reassigned')); list.reload() }} />}
    </div>
  )
}

function CreateTask({ onClose, onDone }) {
  const { t } = useLang()
  const { user, isAdmin } = useAuth()
  const residents = useLoad(() => api.residents(), [])
  const [f, setF] = useState({ resident_id: window.history.state?.usr?.resident_id || '', task_title: '', description: '', priority: 'Medium', due_date: today(), due_time: '10:00', assigned_worker_id: isAdmin ? STAFF[0].id : user.worker_id })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const set = k => e => setF({ ...f, [k]: e.target.value })
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr('')
    try { await api.addTask(f); onDone() } catch (ex) { setErr(errText(ex, t)) } finally { setBusy(false) }
  }
  return (
    <Modal title={t('addTask')} onClose={onClose}>
      <form className="form" onSubmit={submit}>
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

export function Reassign({ task, onClose, onDone }) {
  const { t } = useLang()
  const others = STAFF.filter(s => s.id !== task.assigned_worker_id)
  const [to, setTo] = useState(others[0]?.id || '')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr('')
    try { await api.reassignTask(task.task_id, to, reason); onDone() } catch (ex) { setErr(errText(ex, t)) } finally { setBusy(false) }
  }
  return (
    <Modal title={`${t('reassign')}: ${task.task_title || task.task_id}`} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label={t('newWorker')} wide req><select required value={to} onChange={e => setTo(e.target.value)}>{others.map(s => <option key={s.id} value={s.id}>{s.name} ({s.id})</option>)}</select></Field>
        <Field label={t('reason')} wide req><input required minLength="3" value={reason} onChange={e => setReason(e.target.value)} /></Field>
        {err && <div className="alert alert-bad wide">{err}</div>}
        <div className="form-actions wide"><button type="button" className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button><button className="btn btn-primary" disabled={busy}>{busy ? t('saving') : t('reassign')}</button></div>
      </form>
    </Modal>
  )
}
