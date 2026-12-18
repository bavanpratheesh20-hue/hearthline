import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { loadTasks, isDone, isOverdue, sortTasks, staffName } from '../lib/tasks'
import { ErrorBox, Loading, Pill } from '../components/ui'
import { StatusPill } from './Tasks'

const num = v => { const n = Number(String(v ?? '').trim()); return Number.isFinite(n) ? n : '—' }

export default function Dashboard() {
  const { user, isAdmin } = useAuth()
  const { t, lang } = useLang()
  const hour = new Date().getHours()
  const greet = hour < 12 ? t('goodMorning') : hour < 17 ? t('goodAfternoon') : t('goodEvening')

  const stats = useLoad(() => api.report(lang), [lang])
  const tasks = useLoad(() => loadTasks(user, isAdmin), [user?.worker_id, isAdmin])
  const comp = useLoad(() => api.compliance(), [])

  const s = stats.data && typeof stats.data === 'object' ? stats.data : {}
  const open = sortTasks((tasks.data || []).filter(x => !isDone(x))).slice(0, 6)
  const overdueComp = (comp.data || []).length

  const cards = [
    { k: 'totalResidents', v: s.total_residents, to: 'residents' },
    { k: 'pendingTasks', v: s.pending_tasks, to: 'tasks', tone: 'warn' },
    { k: 'overdueTasks', v: s.overdue_tasks, to: 'tasks', tone: 'bad' },
    { k: 'totalIncidents', v: s.total_incidents, to: 'incidents' },
    { k: 'totalClaims', v: s.total_reimbursements, to: 'claims' },
    { k: 'complianceIssues', v: s.compliance_issues, to: 'compliance', tone: 'bad' },
  ]

  return (
    <div className="stack">
      <div className="welcome">
        <div>
          <h1>{greet}, {user?.full_name?.split(' ')[0]}</h1>
          <p className="muted">{new Date().toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
      </div>

      {!comp.loading && !comp.error && (
        overdueComp > 0
          ? <Link to="/app/compliance" className="alert alert-bad big-alert"><b className="ic">!</b><span><b>{overdueComp}</b> {t('overdueAlert')}</span></Link>
          : <div className="alert alert-ok"><b className="ic ok">✓</b><span>{t('allClear')}</span></div>
      )}

      <div className="stat-grid">
        {cards.map(c => (
          <Link key={c.k} to={`/app/${c.to}`} className={`stat ${c.tone && num(c.v) > 0 ? `stat-${c.tone}` : ''}`}>
            <small>{t(c.k)}</small>
            <b>{stats.loading ? '…' : num(c.v)}</b>
          </Link>
        ))}
      </div>

      <div className="grid-2">
        <section className="panel">
          <div className="panel-head"><h2>{isAdmin ? t('openTasks') : t('myTasks')}</h2><Link to="/app/tasks">{t('viewAll')} →</Link></div>
          {tasks.loading ? <Loading /> : tasks.error ? <ErrorBox error={tasks.error} onRetry={tasks.reload} /> : open.length === 0 ? <p className="empty">{t('noTasks')}</p> : (
            <ul className="task-mini">
              {open.map(x => (
                <li key={x.task_id}>
                  <div><b>{x.task_title || x.task_description || x.task_id}</b>
                    <small>{x.due_date} {x.due_time?.slice(0, 5)} · {staffName(x.assigned_worker_id)}</small></div>
                  {isOverdue(x) ? <Pill kind="bad">{t('overdue')}</Pill> : <StatusPill status={x.status} />}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel panel-ai">
          <div className="panel-head"><h2><span className="ai-badge">✦ AI</span> {t('aiSummary')}</h2>
            <button className="btn btn-ghost btn-sm" onClick={stats.reload} disabled={stats.loading}>{t('refresh')}</button></div>
          {stats.loading ? <Loading /> : stats.error ? <ErrorBox error={stats.error} onRetry={stats.reload} /> : <p className="ai-text">{s.ai_summary || (typeof stats.data === 'string' ? stats.data : '—')}</p>}
          <div className="quick">
            <h3>{t('quickActions')}</h3>
            <Link className="btn btn-primary" to="/app/incidents">+ {t('reportIncident')}</Link>
            <Link className="btn btn-soft" to="/app/tasks">+ {t('addTask')}</Link>
            <Link className="btn btn-soft" to="/app/claims">+ {t('fileClaim')}</Link>
          </div>
        </section>
      </div>
    </div>
  )
}
