import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { useCountUp } from '../lib/useCountUp'
import { loadTasks, isDone, isOverdue, sortTasks, staffName } from '../lib/tasks'
import { ErrorBox, Loading, Pill } from '../components/ui'
import { TaskRing, WeekBars } from '../components/Charts'
import { StatusPill } from './Tasks'
import MyShift from './MyShift'
import Greeting from '../components/Greeting'

const num = v => { const n = Number(String(v ?? '').trim()); return Number.isFinite(n) && String(v ?? '').trim() !== '' ? n : null }

function Tile({ label, value, to, tone, icon, i, loading }) {
  const n = useCountUp(value)
  return (
    <Link to={`/app/${to}`} className={`tile rise tile-${tone || 'teal'}`} style={{ '--i': i }}>
      <span className="tile-ic" aria-hidden="true">{icon}</span>
      <small>{label}</small>
      <b>{loading ? '…' : value == null ? '—' : n}</b>
    </Link>
  )
}

export default function Dashboard() {
  const { isAdmin } = useAuth()
  return isAdmin ? <AdminHome /> : <MyShift />
}

function AdminHome() {
  const { user } = useAuth()
  const { t, lang } = useLang()
  const [aiLang, setAiLang] = useState(lang)
  useEffect(() => { setAiLang(lang) }, [lang])

  const stats = useLoad(() => api.report(aiLang), [aiLang])
  const tasks = useLoad(() => loadTasks(user, true), [user?.worker_id])
  const comp = useLoad(() => api.compliance(), [])
  const [last, setLast] = useState({})
  useEffect(() => { if (stats.data && typeof stats.data === 'object') setLast(stats.data) }, [stats.data])

  const s = last
  const all = tasks.data || []
  const openList = sortTasks(all.filter(x => !isDone(x)))
  const overdue = all.filter(isOverdue).length
  const compCount = (comp.data || []).length
  // Overdue is counted here from the live task list, because the backend
  // summary can lag behind (it showed 0 while compliance had an overdue task).
  const alertCount = tasks.loading || comp.loading ? null : Math.max(compCount, overdue)

  const tiles = [
    { k: 'totalResidents', v: num(s.total_residents), to: 'residents', icon: '⌂', loading: stats.loading && s.total_residents == null },
    { k: 'openTasksTile', v: tasks.loading ? null : openList.length, to: 'tasks', icon: '✓', tone: 'amber', loading: tasks.loading },
    { k: 'incidentsLogged', v: num(s.total_incidents), to: 'incidents', icon: '△', tone: 'sky', loading: stats.loading && s.total_incidents == null },
    { k: 'alerts', v: alertCount, to: 'compliance', icon: '!', tone: alertCount ? 'red' : 'green', loading: alertCount == null },
  ]
  const summary = stats.data && typeof stats.data === 'object' ? stats.data.ai_summary : typeof stats.data === 'string' ? stats.data : ''

  return (
    <div className="stack">
      <section className="hero-card rise">
        <Greeting name={user?.full_name?.split(' ')[0]} sub={t('homeAtGlance')} />
        <span className="live"><i />{t('liveNow')}</span>
        <div className="tiles">
          {tiles.map((c, i) => <Tile key={c.k} i={i} label={t(c.k)} value={c.v} to={c.to} tone={c.tone} icon={c.icon} loading={c.loading} />)}
        </div>
      </section>

      {!comp.loading && !comp.error && (
        compCount > 0 || overdue > 0
          ? <Link to="/app/compliance" className="alert alert-bad big-alert rise"><b className="ic">!</b><span><b>{Math.max(compCount, overdue)}</b> {t('overdueAlert')}</span><span className="alert-go">→</span></Link>
          : <div className="alert alert-ok rise"><b className="ic ok">✓</b><span>{t('allClear')}</span></div>
      )}

      <div className="grid-3">
        <section className="panel rise" style={{ '--i': 1 }}>
          <div className="panel-head"><h2>{t('taskProgress')}</h2></div>
          {tasks.loading ? <Loading /> : tasks.error ? <ErrorBox error={tasks.error} onRetry={tasks.reload} /> : <TaskRing tasks={all} />}
        </section>
        <section className="panel rise" style={{ '--i': 2 }}>
          <div className="panel-head"><h2>{t('tasksThisWeek')}</h2></div>
          {tasks.loading ? <Loading /> : tasks.error ? null : <WeekBars tasks={all} />}
          <p className="muted small chart-note">{t('chartHint')}</p>
        </section>
        <section className="note-card rise" style={{ '--i': 3 }}>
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

      <div className="grid-2">
        <section className="panel rise" style={{ '--i': 4 }}>
          <div className="panel-head"><h2>{t('openTasks')}</h2><Link to="/app/tasks">{t('viewAll')} →</Link></div>
          {tasks.loading ? <Loading /> : tasks.error ? <ErrorBox error={tasks.error} onRetry={tasks.reload} /> : openList.length === 0 ? <p className="empty">{t('allDoneTitle')}</p> : (
            <ul className="task-mini">
              {openList.slice(0, 6).map(x => (
                <li key={x.task_id}>
                  <div><b>{x.task_title || x.task_description || x.task_id}</b>
                    <small>{x.due_date} {x.due_time?.slice(0, 5)} · {staffName(x.assigned_worker_id)}</small></div>
                  {isOverdue(x) ? <Pill kind="bad">{t('overdue')}</Pill> : <StatusPill status={x.status} />}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="panel rise" style={{ '--i': 5 }}>
          <div className="panel-head"><h2>{t('quickActions')}</h2></div>
          <div className="quick">
            <Link className="qa qa-red" to="/app/incidents"><span>△</span>{t('reportIncident')}</Link>
            <Link className="qa" to="/app/tasks"><span>✓</span>{t('addTask')}</Link>
            <Link className="qa" to="/app/claims"><span>₹</span>{t('fileClaim')}</Link>
            <Link className="qa" to="/app/residents"><span>⌂</span>{t('addResident')}</Link>
          </div>
        </section>
      </div>
    </div>
  )
}
