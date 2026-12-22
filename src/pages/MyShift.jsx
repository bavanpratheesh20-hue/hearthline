import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { loadTasks, isCancelled, isDone, isOpen, isOverdue, localDay, sortTasks } from '../lib/tasks'
import { ErrorBox, Loading, Pill, Toast, fmtDate } from '../components/ui'
import Greeting from '../components/Greeting'
import { currentShift } from './Shifts'
import { riskOf } from '../lib/risk'

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

// Mobile-first home for caregivers: today's checklist with big buttons.
export default function MyShift() {
  const { user } = useAuth()
  const { t } = useLang()
  const list = useLoad(() => loadTasks(user, false), [user?.worker_id])
  const residents = useLoad(() => api.residents(), [])
  const who = id => (residents.data || []).find(r => r.resident_id === id)?.full_name || id
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState(null)
  const [toast, setToast] = useState('')
  const [party, setParty] = useState(false)
  const wasOpen = useRef(null)

  const today = iso(new Date())
  const all = sortTasks((list.data || []).filter(x => !isCancelled(x)))
  const shift = all.filter(x => x.due_date <= today && (!isDone(x) || x.due_date === today))
  const upcoming = all.filter(x => x.due_date > today && !isDone(x)).slice(0, 5)
  const done = shift.filter(isDone).length
  const openCount = shift.length - done
  const allDone = !list.loading && !list.error && all.length > 0 && openCount === 0

  // Celebrate when the last open task gets ticked off.
  useEffect(() => {
    if (list.loading) return
    if (wasOpen.current > 0 && openCount === 0) { setParty(true); setTimeout(() => setParty(false), 4000) }
    wasOpen.current = openCount
  }, [openCount, list.loading])

  // "Done" waits 5 s with an Undo bar before saving (mis-taps happen on phones).
  const [undo, setUndo] = useState(null)
  const undoRef = useRef(null)
  useEffect(() => () => { const u = undoRef.current; if (u) { clearTimeout(u.timer); api.updateTask(u.x.task_id, 'Completed').catch(() => {}) } }, [])
  function finish(x) {
    if (undoRef.current) { const p = undoRef.current; clearTimeout(p.timer); save(p.x, 'Completed') }
    const u = { x }
    u.timer = setTimeout(() => { undoRef.current = null; setUndo(null); save(x, 'Completed') }, 5000)
    undoRef.current = u; setUndo(u)
    list.setData(d => (d || []).map(y => y.task_id === x.task_id ? { ...y, status: 'Completed', _prev: y.status } : y))
  }
  function undoDone() {
    const u = undoRef.current; if (!u) return
    clearTimeout(u.timer); undoRef.current = null; setUndo(null)
    list.setData(d => (d || []).map(y => y.task_id === u.x.task_id ? { ...y, status: y._prev || 'Pending' } : y))
  }
  const set = (x, status) => (status === 'Completed' ? finish(x) : save(x, status))

  async function save(x, status) {
    setBusy(x.task_id); setErr(null)
    try {
      await api.updateTask(x.task_id, status)
      list.setData(d => (d || []).map(y => y.task_id === x.task_id ? { ...y, status } : y))
      if (status !== 'Completed') { setToast(t('taskUpdated')); setTimeout(() => setToast(''), 2500) }
    } catch (e) { setErr(e); list.reload() } finally { setBusy('') }
  }

  const next = shift.find(x => !isDone(x))
  const pct = shift.length ? Math.round((done / shift.length) * 100) : 0
  return (
    <div className="stack shift">
      <section className="hero-card rise">
        <Greeting name={user?.full_name?.split(' ')[0]} sub={t('myShift')} />
        {!list.loading && shift.length > 0 && (
          <div className="shift-bar" aria-label={`${done} / ${shift.length} ${t('shiftProgress')}`}>
            <div className="shift-track"><span style={{ width: `${pct}%` }} /></div>
            <span><b>{done} / {shift.length}</b> <span className="muted">{t('shiftProgress')}</span></span>
          </div>
        )}
      </section>
      {!list.loading && next && <NextTask x={next} who={who(next.resident_id)} busy={busy === next.task_id} onDone={() => set(next, 'Completed')} onStart={() => set(next, 'In Progress')} t={t} />}
      <Handover residents={residents.data || []} me={user?.worker_id} t={t} flash={m => { setToast(m); setTimeout(() => setToast(''), 2500) }} />
      <Toast msg={toast} />
      <ErrorBox error={err} />

      {list.loading ? <Loading /> : list.error ? <ErrorBox error={list.error} onRetry={list.reload} /> : allDone ? (
        <section className={`panel all-done rise ${party ? 'party' : ''}`}>
          {party && <div className="confetti" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</div>}
          <span className="done-heart" aria-hidden="true">♥</span>
          <h2>{t('allDoneTitle')}</h2>
          <p className="muted">{t('allDoneSub')}</p>
        </section>
      ) : shift.length === 0 && upcoming.length === 0 ? (
        <p className="panel empty">{t('noTasksShift')}</p>
      ) : (
        <section className="stack">
          <h2 className="sec-title">{t('todayAndOverdue')}</h2>
          <ul className="checklist">
            {shift.map((x, i) => {
              const d = isDone(x), late = isOverdue(x), prog = (x.status || '').toLowerCase() === 'in progress'
              return (
                <li key={x.task_id} className={`check-item rise ${d ? 'is-done' : ''} ${late ? 'is-late' : ''}`} style={{ '--i': i }}>
                  <button className="tick" disabled={d || busy === x.task_id} onClick={() => set(x, 'Completed')} aria-label={t('markDone')}>{d ? '✓' : busy === x.task_id ? '…' : ''}</button>
                  <div className="check-body">
                    <b>{x.task_title || x.task_description || x.task_id}</b>
                    <small>{x.due_time?.slice(0, 5)} · {who(x.resident_id)}{x.description ? ` · ${x.description}` : ''}</small>
                  </div>
                  <div className="check-side">
                    {d ? <Pill kind="ok">{t('completed')}</Pill> : late ? <Pill kind="bad">{t('overdue')}</Pill> : prog ? <Pill kind="info">{t('inProgress')}</Pill> : null}
                    {!d && !prog && <button className="btn btn-soft btn-sm" disabled={busy === x.task_id} onClick={() => set(x, 'In Progress')}>{t('start')}</button>}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {!list.loading && upcoming.length > 0 && (
        <section className="stack">
          <h2 className="sec-title">{t('upcoming')}</h2>
          <ul className="checklist soft">
            {upcoming.map(x => (
              <li key={x.task_id} className="check-item">
                <span className="tick ghost" />
                <div className="check-body"><b>{x.task_title || x.task_id}</b><small>{fmtDate(x.due_date)} {x.due_time?.slice(0, 5)} · {who(x.resident_id)}</small></div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {undo && (
        <div className="undo-bar" role="status">
          <span>✓ <b>{undo.x.task_title || undo.x.task_id}</b> {t('tk_markedDone')}</span>
          <button className="btn btn-sm" onClick={undoDone}>↶ {t('tk_undo')}</button>
          <i key={undo.x.task_id} className="undo-timer" />
        </div>
      )}
      <Link to="/app/incidents" state={{ open: true }} className="report-fab">△ {t('reportIncident')}</Link>
    </div>
  )
}

// Big "Next task" card with a live countdown and one-tap Done.
function NextTask({ x, who, busy, onDone, onStart, t }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(id) }, [])
  const mins = Math.round((new Date(`${x.due_date}T${x.due_time || '23:59'}`) - now) / 60000)
  const abs = Math.abs(mins)
  const span = abs < 60 ? `${abs} ${t('tk_min')}` : abs < 1440 ? `${Math.floor(abs / 60)} ${t('tk_h')} ${abs % 60 ? `${abs % 60} ${t('tk_min')}` : ''}` : `${Math.floor(abs / 1440)} ${t('tk_d')}`
  const late = mins < 0, soon = !late && mins <= 30
  const prog = (x.status || '').toLowerCase() === 'in progress'
  return (
    <section className={`next-card rise ${late ? 'late' : soon ? 'soon' : ''}`}>
      <div className="nc-top"><span className="nc-kick">{t('tk_nextUp')}</span>{prog && <Pill kind="info">{t('inProgress')}</Pill>}</div>
      <h2>{x.task_title || x.task_id}</h2>
      <p className="nc-who">{who} · {x.due_time?.slice(0, 5)}</p>
      <div className="nc-count" aria-live="polite">{late ? `${span} ${t('tk_late')}` : `${t('tk_in')} ${span}`}</div>
      <div className="nc-acts">
        <button className="btn nc-done" disabled={busy} onClick={onDone}>{busy ? '…' : `✓ ${t('markDone')}`}</button>
        {!prog && <button className="btn nc-start" disabled={busy} onClick={onStart}>{t('start')}</button>}
      </div>
    </section>
  )
}

// Shift handover for the caregiver: built from data already loaded (no SNS call, 0 credits).
const PREV = { Morning: ['Night', -1], Evening: ['Morning', 0], Night: ['Evening', 0] }
function Handover({ residents, me, t, flash }) {
  const cur = currentShift()
  const [pk, back] = PREV[cur.k]
  const d = new Date(`${cur.date}T12:00`); d.setDate(d.getDate() + back)
  const pDate = iso(d)
  const extra = useLoad(async () => {
    const [tasks, incs, staff, shifts] = await Promise.all([api.allTasks(), api.incidents(), api.staff(), api.shifts(pDate, pDate).catch(() => [])])
    return { tasks, incs, staff, shifts }
  }, [pDate])
  if (extra.loading || extra.error || !residents.length) return null
  const today = iso(new Date())
  const mine = new Set(residents.map(r => r.resident_id))
  const name = id => residents.find(r => r.resident_id === id)?.full_name || id
  const tasks = (extra.data.tasks || []).filter(x => mine.has(x.resident_id))
  const carry = tasks.filter(x => isOpen(x) && x.due_date <= today)
  const late = carry.filter(isOverdue).length
  const incs = (extra.data.incs || []).filter(x => mine.has(x.resident_id) && localDay(x.created_at) === today)
  const high = residents.filter(r => riskOf(r, tasks) === 'high')
  const staffName = id => (extra.data.staff || []).find(s => s.worker_id === id)?.full_name || id
  const before = [...new Set((extra.data.shifts || []).filter(s => s.shift === pk && s.worker_id !== me).map(s => staffName(s.worker_id)))]
  const lines = [
    before.length ? `${t('hoLastShift')} (${t('sh' + pk)}): ${before.join(', ')}.` : '',
    carry.length ? `${carry.length} ${t('hoCarry')}${late ? ` (${late} ${t('hintOverdue')})` : ''}.` : t('hoNoCarry'),
    incs.length ? `${incs.length} ${t('hoInc')}: ${incs.map(x => `${x.category} · ${name(x.resident_id)}`).join('; ')}.` : t('hoNoInc'),
    high.length ? `${t('hoWatch')}: ${high.map(r => r.full_name).join(', ')}.` : '',
  ].filter(Boolean)
  return (
    <section className="panel handover rise">
      <div className="panel-head"><h2>{t('handover')}</h2><small className="muted">{t('hoForYou')}</small></div>
      <ul className="ho-list">{lines.map((h, i) => <li key={i}>{h}</li>)}</ul>
      <button className="btn btn-ghost btn-sm" onClick={() => { (navigator.clipboard ? navigator.clipboard.writeText(lines.join('\n')) : Promise.reject()).then(() => flash(t('copied')), () => {}) }}>{t('copyNote')}</button>
    </section>
  )
}
