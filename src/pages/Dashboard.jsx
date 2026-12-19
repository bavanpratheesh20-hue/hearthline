import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { useCountUp } from '../lib/useCountUp'
import { loadTasks, isDone, isOverdue, sortTasks, staffName } from '../lib/tasks'
import { ErrorBox, Loading, Pill, Toast } from '../components/ui'
import { TaskRing, WeekBars } from '../components/Charts'
import { Reassign } from './Tasks'
import { STAFF } from '../lib/config'
import { riskOf, initials } from '../lib/risk'
import { readLog } from '../lib/localLog'
import MyShift from './MyShift'
import Greeting from '../components/Greeting'

const num = v => { const n = Number(String(v ?? '').trim()); return Number.isFinite(n) && String(v ?? '').trim() !== '' ? n : null }

function Tile({ label, value, to, tone, icon, i, loading, hint }) {
  const n = useCountUp(value)
  return (
    <Link to={`/app/${to}`} className={`tile rise tile-${tone || 'teal'}`} style={{ '--i': i }}>
      <span className="tile-ic" aria-hidden="true">{icon}</span>
      <small>{label}</small>
      <b>{loading ? '…' : value == null ? '—' : n}</b>
      {hint && !loading && <em className="tile-hint">{hint}</em>}
    </Link>
  )
}

export default function Dashboard() {
  const { isAdmin } = useAuth()
  return isAdmin ? <AdminHome /> : <MyShift />
}

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const ago = (d, lang) => {
  const m = Math.round((Date.now() - new Date(d).getTime()) / 60000)
  if (!Number.isFinite(m)) return ''
  const rtf = new Intl.RelativeTimeFormat(lang === 'ta' ? 'ta' : 'en', { numeric: 'auto' })
  if (Math.abs(m) < 60) return rtf.format(-m, 'minute')
  if (Math.abs(m) < 1440) return rtf.format(-Math.round(m / 60), 'hour')
  return rtf.format(-Math.round(m / 1440), 'day')
}

function AdminHome() {
  const { user } = useAuth()
  const { t, lang } = useLang()
  const [aiLang, setAiLang] = useState(lang)
  useEffect(() => { setAiLang(lang) }, [lang])

  const stats = useLoad(() => api.report(aiLang), [aiLang])
  const tasks = useLoad(() => loadTasks(user, true), [user?.worker_id])
  const comp = useLoad(() => api.compliance(), [])
  const res = useLoad(() => api.residents(), [])
  const incs = useLoad(() => api.incidents().catch(() => null), [])
  const clms = useLoad(() => api.claims().catch(() => null), [])
  const [last, setLast] = useState({})
  const [moving, setMoving] = useState(null)
  const [toast, setToast] = useState('')
  useEffect(() => { if (stats.data && typeof stats.data === 'object') setLast(stats.data) }, [stats.data])

  const s = last
  const all = tasks.data || []
  const residents = res.data || []
  const openList = all.filter(x => !isDone(x))
  const overdueList = sortTasks(all.filter(isOverdue))
  const compList = comp.data || []
  const highRes = residents.filter(r => riskOf(r, all) === 'high')
  const resName = id => residents.find(r => r.resident_id === id)?.full_name || id
  // Overdue is counted from the live task list, because the backend summary can lag.
  const alertCount = tasks.loading || comp.loading ? null : Math.max(compList.length, overdueList.length)

  const tiles = [
    { k: 'totalResidents', v: num(s.total_residents), to: 'residents', icon: '⌂', loading: stats.loading && s.total_residents == null,
      hint: res.loading ? '' : highRes.length ? `${highRes.length} ${t('hintNeedWatch')}` : t('hintAllGood') },
    { k: 'openTasksTile', v: tasks.loading ? null : openList.length, to: 'tasks', icon: '✓', tone: 'amber', loading: tasks.loading,
      hint: overdueList.length ? `${overdueList.length} ${t('hintOverdue')}` : t('hintAllGood') },
    { k: 'incidentsLogged', v: num(s.total_incidents), to: 'incidents', icon: '△', tone: 'sky', loading: stats.loading && s.total_incidents == null,
      hint: incs.data ? `${incs.data.filter(x => (x.created_at || x.incident_date || '').slice(0, 10) === iso(new Date())).length} ${t('hintToday')}` : num(s.total_reimbursements) != null ? `${num(s.total_reimbursements)} ${t('hintClaims')}` : '' },
    { k: 'alerts', v: alertCount, to: 'compliance', icon: '!', tone: alertCount ? 'red' : 'green', loading: alertCount == null,
      hint: compList.length ? `${compList.length} ${t('hintCompliance')}` : t('hintAllGood') },
  ]
  const summary = stats.data && typeof stats.data === 'object' ? stats.data.ai_summary : typeof stats.data === 'string' ? stats.data : ''

  // One list for everything that needs a person now.
  const overdueIds = new Set(overdueList.map(x => x.task_id))
  const attention = [
    ...overdueList.map(x => ({ key: x.task_id, tone: 'bad', icon: '⏰', title: x.task_title || x.task_id, sub: `${t('overdueBy')} · ${x.due_date} ${x.due_time?.slice(0, 5) || ''} · ${staffName(x.assigned_worker_id)} · ${resName(x.resident_id)}`, task: x })),
    ...compList.filter(c => !overdueIds.has(c.task_id)).map((c, i) => ({ key: `c${i}`, tone: 'bad', icon: '!', title: c.task_title || c.title || t('compItem'), sub: `${t('compItem')}${c.due_date ? ` · ${c.due_date}` : ''}`, to: '/app/compliance' })),
    ...highRes.map(r => ({ key: r.resident_id, tone: 'warn', icon: '♥', title: r.full_name, sub: `${t('highAttentionRes')} · ${r.medical_conditions || r.resident_id}`, to: '/app/residents' })),
  ]

  // Staff on shift: today's tasks per person.
  const today = iso(new Date())
  const staff = STAFF.map(p => {
    const mine = all.filter(x => x.assigned_worker_id === p.id && (x.due_date === today || isOverdue(x)))
    const left = mine.filter(x => !isDone(x)).length
    return { ...p, total: mine.length, left, done: mine.length - left, late: mine.filter(isOverdue).length }
  })

  // Activity feed from today's tasks plus reports filed here.
  const feed = [
    ...all.filter(x => x.due_date === today && ((x.status || '').toLowerCase() !== 'pending' || isDone(x))).map(x => ({
      at: x.completed_at || x.updated_at || `${x.due_date}T${x.due_time || '00:00'}`, icon: isDone(x) ? '✓' : '▶', tone: isDone(x) ? 'ok' : 'info',
      text: <><b>{staffName(x.assigned_worker_id)}</b> {isDone(x) ? t('actCompleted') : t('actStarted')} <b>{x.task_title || x.task_id}</b></> })),
    ...(incs.data || []).filter(x => (x.created_at || '').slice(0, 10) === today).map(x => ({
      at: x.created_at, icon: '△', tone: 'warn',
      text: <><b>{t('actIncident')}</b>: {x.category}{x.location ? ` · ${x.location}` : ''} · {resName(x.resident_id)}</> })),
    ...(clms.data || []).filter(x => (x.created_at || '').slice(0, 10) === today).map(x => ({
      at: x.created_at, icon: '₹', tone: 'info',
      text: <><b>{t('actClaim')}</b>: {x.claim_category} ₹{x.claim_amount} · {resName(x.resident_id)}</> })),
    ...(incs.data && clms.data ? [] : readLog().filter(e => (e.at || '').slice(0, 10) === today).map(e => ({
      at: e.at, icon: e.type === 'incident' ? '△' : '₹', tone: e.type === 'incident' ? 'warn' : 'info',
      text: <><b>{e.type === 'incident' ? t('actIncident') : t('actClaim')}</b>: {e.title} · {resName(e.resident_id)}</> }))),
  ].filter(f => new Date(f.at) <= new Date()).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 8)

  const flash = m => { setToast(m); setTimeout(() => setToast(''), 3000) }
  return (
    <div className="stack">
      <Toast msg={toast} />
      <section className="hero-card rise">
        <Greeting name={user?.full_name?.split(' ')[0]} sub={t('homeAtGlance')} />
        <span className="live"><i />{t('liveNow')}</span>
        <div className="tiles">
          {tiles.map((c, i) => <Tile key={c.k} i={i} label={t(c.k)} value={c.v} to={c.to} tone={c.tone} icon={c.icon} loading={c.loading} hint={c.hint} />)}
        </div>
        <div className="quick-bar">
          <Link to="/app/incidents" className="qb red">△ {t('reportIncident')}</Link>
          <Link to="/app/tasks" className="qb">+ {t('addTask')}</Link>
          <Link to="/app/claims" className="qb">₹ {t('fileClaim')}</Link>
          <Link to="/app/residents" className="qb">⌂ {t('addResident')}</Link>
        </div>
      </section>

      <div className="grid-2">
        <section className="panel attn rise" style={{ '--i': 1 }}>
          <div className="panel-head"><h2>{t('needsAttention')} {attention.length > 0 && <span className="count-badge">{attention.length}</span>}</h2></div>
          {tasks.loading || comp.loading ? <Loading /> : tasks.error ? <ErrorBox error={tasks.error} onRetry={tasks.reload} /> : attention.length === 0 ? (
            <div className="calm"><span className="big-check">✓</span><p>{t('allCalm')}</p></div>
          ) : (
            <ul className="attn-list">
              {attention.slice(0, 7).map((a, i) => (
                <li key={a.key} className={`attn-item tone-${a.tone} rise`} style={{ '--i': i }}>
                  <span className="attn-ic">{a.icon}</span>
                  <div className="attn-body"><b>{a.title}</b><small>{a.sub}</small></div>
                  {a.task ? <button className="btn btn-soft btn-sm" onClick={() => setMoving(a.task)}>{t('reassign')}</button>
                    : <Link className="btn btn-ghost btn-sm" to={a.to}>{t('view')} →</Link>}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="note-card rise" style={{ '--i': 2 }}>
          <div className="note-head">
            <span className="ai-badge">✦ AI</span>
            <div><b>{t('aiNoteCard')}</b><small>{t('aiSummary')}</small></div>
          </div>
          {stats.loading ? <Loading /> : stats.error ? <ErrorBox error={stats.error} onRetry={stats.reload} /> : <p className={`note-text ${aiLang === 'ta' ? 'ta' : ''}`}>{summary || '—'}</p>}
          <div className="note-foot">
            <button className="btn btn-soft btn-sm" onClick={() => setAiLang(aiLang === 'ta' ? 'en' : 'ta')} disabled={stats.loading}>{aiLang === 'ta' ? t('readInEnglish') : t('readInTamil')}</button>
            <button className="btn btn-ghost btn-sm" onClick={stats.reload} disabled={stats.loading}>↻ {t('refresh')}</button>
          </div>
        </section>
      </div>

      <div className="grid-2 even">
        <section className="panel rise" style={{ '--i': 3 }}>
          <div className="panel-head"><h2>{t('staffOnShift')}</h2><Link to="/app/tasks">{t('viewAll')} →</Link></div>
          {tasks.loading ? <Loading /> : (
            <ul className="staff-list">
              {staff.map(p => {
                const pct = p.total ? Math.round((p.done / p.total) * 100) : 0
                const tag = p.total === 0 ? ['info', t('noShiftTasks')] : p.left === 0 ? ['ok', t('free')] : p.left >= 3 || p.late ? ['warn', t('overloaded')] : null
                return (
                  <li key={p.id} className="staff-row">
                    <span className="avatar">{initials(p.name)}</span>
                    <div className="staff-body">
                      <div className="staff-top"><b>{p.name}</b>{tag && <Pill kind={tag[0]}>{tag[1]}</Pill>}</div>
                      <div className="staff-bar"><span style={{ width: `${pct}%` }} /></div>
                      <small>{p.left} {t('tasksLeft')} · {p.done}/{p.total}{p.late ? ` · ${p.late} ${t('overdueBy')}` : ''}</small>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
        <section className="panel rise" style={{ '--i': 4 }}>
          <div className="panel-head"><h2>{t('activity')}</h2></div>
          {tasks.loading ? <Loading /> : feed.length === 0 ? <p className="empty">{t('activityEmpty')}</p> : (
            <ol className="feed">
              {feed.map((f, i) => (
                <li key={i} className={`feed-item tone-${f.tone} rise`} style={{ '--i': i }}>
                  <span className="feed-ic">{f.icon}</span>
                  <div><p>{f.text}</p><small>{ago(f.at, lang)}</small></div>
                </li>
              ))}
            </ol>
          )}
          <p className="muted small chart-note">{t('actNote')}</p>
        </section>
      </div>

      <div className="grid-2 even">
        <section className="panel rise" style={{ '--i': 5 }}>
          <div className="panel-head"><h2>{t('taskProgress')}</h2></div>
          {tasks.loading ? <Loading /> : tasks.error ? null : <TaskRing tasks={all} />}
        </section>
        <section className="panel rise" style={{ '--i': 6 }}>
          <div className="panel-head"><h2>{t('tasksThisWeek')}</h2></div>
          {tasks.loading ? <Loading /> : tasks.error ? null : <WeekBars tasks={all} />}
          <p className="muted small chart-note">{t('chartHint')}</p>
        </section>
      </div>

      {moving && <Reassign task={moving} onClose={() => setMoving(null)} onDone={() => { setMoving(null); flash(t('reassigned')); tasks.reload() }} />}
    </div>
  )
}
