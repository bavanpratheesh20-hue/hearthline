import { useState } from 'react'
import { api, appData, dataAt } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang, locale } from '../lib/i18n'
import { ErrorBox, PageHead } from '../components/ui'
import { TaskRing, WeekBars } from '../components/Charts'
import { LogoMark } from '../components/Logo'
import { loadTasks, isOpen, isOverdue, onTimeScore, staffName } from '../lib/tasks'
import { getReview } from '../lib/reviews'
import { printDoc, header, table, kpis, footer, esc } from '../lib/printDoc'

const KEYS = [['total_residents', 'totalResidents'], ['pending_tasks', 'pendingTasks'], ['overdue_tasks', 'overdueTasks'], ['total_incidents', 'totalIncidents'], ['total_reimbursements', 'totalClaims'], ['on_time', 'rpOnTime']]
const rupee = n => `₹${Number(n || 0).toLocaleString('en-IN')}`
const countBy = (rows, f) => Object.entries(rows.reduce((m, x) => { const k = f(x) || '—'; m[k] = (m[k] || 0) + 1; return m }, {})).sort((a, b) => b[1] - a[1])

function HBars({ rows, fmt = v => v }) {
  const max = Math.max(1, ...rows.map(r => r[1]))
  if (!rows.length) return <p className="muted small">—</p>
  return <ul className="hbars">{rows.map(([k, v]) => <li key={k}><span>{k}</span><i><em style={{ width: `${(v / max) * 100}%` }} /></i><b>{fmt(v)}</b></li>)}</ul>
}

// Admin only: a one-page report (numbers, charts, AI summary) that prints or saves as PDF.
export default function Reports() {
  const { t, lang } = useLang()
  const { user, isAdmin } = useAuth()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const [r, setR] = useState(null)
  if (!isAdmin) return <p className="panel empty">{t('adminOnly')}</p>

  async function run() {
    setBusy(true); setErr(null)
    try {
      const soft = p => p.catch(() => [])
      // Load fresh records if the kept copy is over 10 minutes old, so the numbers match the AI summary.
      if (!(Date.now() - new Date(dataAt() || 0) < 6e5)) await appData(true).catch(() => {})
      const [rep, tasks, incidents, claims] = await Promise.all([api.report(lang), soft(loadTasks(user, true)), soft(api.incidents()), soft(api.claims())])
      const obj = rep && typeof rep === 'object' ? { ...rep } : { ai_summary: String(rep ?? '') }
      // Every number on the page is counted from the same records as the charts and tables below it.
      const residents = await soft(api.residents())
      Object.assign(obj, { total_residents: residents.length, pending_tasks: tasks.filter(isOpen).length, overdue_tasks: tasks.filter(isOverdue).length, total_incidents: incidents.length, total_reimbursements: claims.length, on_time: `${onTimeScore(tasks).score}%` })
      setR({ obj, tasks, incidents, claims, at: new Date() })
    } catch (e) { setErr(e) } finally { setBusy(false) }
  }
  const o = r?.obj || {}
  const spend = r ? Object.entries(r.claims.reduce((m, x) => { const k = x.claim_category || '—'; m[k] = (m[k] || 0) + Number(x.claim_amount || 0); return m }, {})).sort((a, b) => b[1] - a[1]) : []
  const late = r ? r.tasks.filter(isOverdue) : []
  const openInc = r ? r.incidents.filter(x => (getReview(x.incident_id, x)?.status || 'Open') === 'Open').length : 0
  const pendClaims = r ? r.claims.filter(x => (getReview(x.claim_id, x)?.status || 'Pending') === 'Pending').length : 0
  const printReport = () => printDoc(t('reportsTitle'), `<div class="doc">${header(t('reportsTitle'), `${esc(t('generatedOn'))} ${esc(r.at.toLocaleString('en-IN'))}<br>${esc(user?.full_name || '')}`)}
${kpis(KEYS.slice(0, 4).map(([k, l]) => [String(o[k] ?? '—').trim(), t(l), k === 'overdue_tasks' && Number(o[k]) > 0]))}
<h2>${esc(t('aiSummary'))}</h2><p>${esc(o.ai_summary || '—')}</p>
<h2>${esc(t('incidentsByType'))} · ${openInc} ${esc(t('stOpen'))}</h2>${table([t('category'), '#'], countBy(r.incidents, x => x.category).map(([k, v]) => [esc(k), v]), '—')}
<h2>${esc(t('spendByCategory'))} · ${pendClaims} ${esc(t('stPending'))}</h2>${table([t('category'), '₹'], spend.map(([k, v]) => [esc(k), rupee(v)]), '—')}
<h2>${esc(t('overdueItems'))}</h2>${table(['ID', t('pTask'), t('dueDate'), t('pAssigned')], late.map(x => [esc(x.task_id), esc(x.task_title), esc(x.due_date), esc(staffName(x.assigned_worker_id))]), '—')}
<div class="sign"><div>Prepared by</div><div>Reviewed by (Administrator)</div></div>${footer()}</div>`)
  return (
    <div className="stack">
      <PageHead title={t('reportsTitle')} sub={t('reportsSub')}>
        {r && <button className="btn btn-ghost" onClick={printReport}>⤓ {t('downloadPdf')}</button>}
        <button className="btn btn-primary" onClick={run} disabled={busy}>{busy ? t('generating') : `✦ ${r ? t('regenerate') : t('generate')}`}</button>
      </PageHead>
      <ErrorBox error={err} onRetry={run} />
      {!r && !busy && <div className="panel empty report-empty"><span className="ai-badge">✦ AI</span><p>{t('reportEmpty')}</p></div>}
      {busy && <div className="state"><span className="spinner" />{t('generating')}</div>}
      {r && !busy && (
        <article className="report-page panel">
          <header className="rp-head">
            <div className="rp-brand"><LogoMark size={36} /><div><b>Hearthline</b><small>{t('reportsTitle')}</small></div></div>
            <small className="muted">{t('generatedOn')} {r.at.toLocaleString(locale(lang))} · {user?.full_name}</small>
          </header>
          <div className="stat-grid">{KEYS.map(([k, l]) => <div className={`stat ${k === 'overdue_tasks' && Number(o[k]) > 0 ? 'stat-bad' : ''}`} key={k}><small>{t(l)}</small><b>{String(o[k] ?? '—').trim()}</b></div>)}</div>
          <section className="ai-card rp-ai"><div className="ai-head"><span className="ai-badge">✦ AI</span><h3>{t('aiSummary')}</h3></div><p className="ai-text">{o.ai_summary || '—'}</p></section>
          <div className="rp-grid">
            <section><h3>{t('taskProgress')}</h3><TaskRing tasks={r.tasks} /></section>
            <section><h3>{t('tasksThisWeek')}</h3><WeekBars tasks={r.tasks} /></section>
            <section><h3>{t('incidentsByType')} <small className="muted">· {openInc} {t('stOpen')}</small></h3><HBars rows={countBy(r.incidents, x => x.category)} /></section>
            <section><h3>{t('spendByCategory')} <small className="muted">· {pendClaims} {t('stPending')}</small></h3><HBars rows={spend} fmt={rupee} /></section>
          </div>
          {late.length > 0 && (
            <section className="rp-late"><h3>{t('overdueItems')}</h3>
              <table className="mini-table"><tbody>{late.map(x => <tr key={x.task_id}><td>{x.task_id}</td><td>{x.task_title}</td><td>{x.due_date}</td><td>{staffName(x.assigned_worker_id)}</td></tr>)}</tbody></table>
            </section>
          )}
          <footer className="rp-foot muted small">{t('aiNote')}</footer>
        </article>
      )}
    </div>
  )
}
