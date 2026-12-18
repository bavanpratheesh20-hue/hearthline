import { useState } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { ErrorBox, PageHead } from '../components/ui'
import { loadTasks, isOverdue } from '../lib/tasks'

const KEYS = [['total_residents', 'totalResidents'], ['total_incidents', 'totalIncidents'], ['total_reimbursements', 'totalClaims'], ['pending_tasks', 'pendingTasks'], ['overdue_tasks', 'overdueTasks'], ['compliance_issues', 'complianceIssues']]

export default function Reports() {
  const { t, lang } = useLang()
  const { user, isAdmin } = useAuth()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const [r, setR] = useState(null)
  const [at, setAt] = useState(null)
  if (!isAdmin) return <p className="panel empty">{t('adminOnly')}</p>

  async function run() {
    setBusy(true); setErr(null)
    try {
      const [rep, tasks] = await Promise.all([api.report(lang), loadTasks(user, true).catch(() => null)])
      // Count overdue tasks from the live task list; the backend figure can lag.
      if (rep && typeof rep === 'object' && tasks) rep.overdue_tasks = tasks.filter(isOverdue).length
      setR(rep); setAt(new Date())
    } catch (e) { setErr(e) } finally { setBusy(false) }
  }
  const obj = r && typeof r === 'object' ? r : {}
  return (
    <div className="stack">
      <PageHead title={t('reportsTitle')} sub={t('reportsSub')}>
        <button className="btn btn-primary" onClick={run} disabled={busy}>{busy ? t('generating') : `✦ ${t('generate')}`}</button>
      </PageHead>
      <ErrorBox error={err} onRetry={run} />
      {r && (
        <div className="report panel">
          <div className="report-head"><h2>Hearthline · {t('reportsTitle')}</h2><small className="muted">{at?.toLocaleString(lang === 'ta' ? 'ta-IN' : 'en-IN')}</small></div>
          <div className="stat-grid">{KEYS.map(([k, l]) => <div className="stat rise" key={k}><small>{t(l)}</small><b>{String(obj[k] ?? '—').trim()}</b></div>)}</div>
          <div className="ai-card"><div className="ai-head"><span className="ai-badge">✦ AI</span><h3>{t('aiSummary')}</h3></div><p className="ai-text">{obj.ai_summary || (typeof r === 'string' ? r : '—')}</p></div>
          <button className="btn btn-ghost no-print" onClick={() => window.print()}>🖨 Print</button>
        </div>
      )}
    </div>
  )
}
