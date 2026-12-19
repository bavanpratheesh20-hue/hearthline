import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { loadTasks, isDone, isOverdue, staffName } from '../lib/tasks'
import { ErrorBox, Loading, PageHead, Pill, Toast, fmtDate } from '../components/ui'
import { Reassign } from './Tasks'
import { issueKind } from './Details'

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const lateBy = (x, t) => {
  const h = Math.max(1, Math.round((Date.now() - new Date(`${x.due_date}T${x.due_time || '23:59'}`)) / 36e5))
  return h < 24 ? `${h} ${t('tk_h')} ${t('tk_late')}` : `${Math.round(h / 24)} ${t('tk_d')} ${t('tk_late')}`
}

// Score = share of tasks due up to now that are not overdue. Admin sees the whole
// home and can Fix (reassign); a caregiver sees only their own tasks and can mark them done.
export default function Compliance() {
  const { t } = useLang()
  const { user, isAdmin } = useAuth()
  const data = useLoad(() => Promise.all([loadTasks(user, isAdmin), api.residents()]), [user?.worker_id, isAdmin])
  const [fixing, setFixing] = useState(null)
  const [group, setGroup] = useState('')
  const [busy, setBusy] = useState('')
  const [toast, setToast] = useState('')
  const [bad, setBad] = useState(false)
  const flash = (m, b = false) => { setBad(b); setToast(m); setTimeout(() => setToast(''), 2500) }
  const [tasks, residents] = data.data || [[], []]
  const name = id => residents.find(r => r.resident_id === id)?.full_name || id
  const now = iso(new Date())
  const due = tasks.filter(x => x.due_date && x.due_date <= now && (isDone(x) || isOverdue(x) || x.due_date < now))
  const late = tasks.filter(isOverdue).sort((a, b) => `${a.due_date}${a.due_time}`.localeCompare(`${b.due_date}${b.due_time}`))
  const score = due.length ? Math.round(((due.length - late.filter(x => x.due_date <= now).length) / due.length) * 100) : 100
  const kind = score >= 90 ? 'ok' : score >= 70 ? 'warn' : 'bad'
  const R = 58, C = 2 * Math.PI * R

  async function markDone(x) {
    setBusy(x.task_id)
    try { await api.updateTask(x.task_id, 'Completed'); flash(t('taskUpdated')); data.reload() } catch { flash(t('error'), true) } finally { setBusy('') }
  }

  return (
    <div className="stack">
      <PageHead title={t('complianceTitle')} sub={isAdmin ? t('complianceSub') : t('complianceMine')}>
      </PageHead>
      <Toast msg={toast} bad={bad} />
      {data.loading ? <Loading /> : data.error ? <ErrorBox error={data.error} onRetry={data.reload} /> : (
        <>
          <section className={`panel comp-score ${kind}`}>
            <svg viewBox="0 0 140 140" className="score-ring" role="img" aria-label={`${t('compScore')} ${score}%`}>
              <circle cx="70" cy="70" r={R} className="ring-bg" />
              <circle cx="70" cy="70" r={R} fill="none" className="score-arc" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${(score / 100) * C} ${C}`} transform="rotate(-90 70 70)" />
              <text x="70" y="72" textAnchor="middle" className="ring-num">{score}%</text>
              <text x="70" y="92" textAnchor="middle" className="ring-sub">{t('compScore')}</text>
            </svg>
            <div>
              <h2>{score >= 90 ? t('compGood') : score >= 70 ? t('compOk') : t('compBad')}</h2>
              <p className="muted">{t('compExplain').replace('{a}', due.length - late.filter(x => x.due_date <= now).length).replace('{b}', due.length)}</p>
              <div className="comp-chips"><Pill kind={late.length ? 'bad' : 'ok'}>{late.length} {t('overdue')}</Pill><Pill kind="info">{due.filter(isDone).length} {t('completed')}</Pill></div>
            </div>
          </section>

          {late.length === 0 ? (
            <div className="panel all-good"><span className="big-check">✓</span><p>{t('noCompliance')}</p></div>
          ) : (
            <section className="stack">
              <div className="rec-top"><h2 className="sec-title">{t('overdueItems')}</h2>
                <div className="tabs">{[['', 'tf_all'], ['worker', 'byCaregiver'], ['resident', 'byResident']].filter(([g]) => isAdmin || g !== 'worker').map(([g, k]) => <button key={g} className={group === g ? 'on' : ''} onClick={() => setGroup(g)}>{t(k)}</button>)}</div></div>
              {Object.entries(late.reduce((m, x) => { const k = group === 'worker' ? staffName(x.assigned_worker_id) : group === 'resident' ? name(x.resident_id) : ''; (m[k] = m[k] || []).push(x); return m }, {})).map(([g, items]) => (
              <div key={g} className="stack">
              {g && <h3 className="sec-title">{g} · {items.length}</h3>}
              <ul className="rec-list">
                {items.map((x, i) => (
                  <li key={x.task_id} className="rec panel rise sev-edge-bad" style={{ '--i': Math.min(i, 10) }}>
                    <div className="rec-main">
                      <div className="rec-top"><Link to={`/app/compliance/${x.task_id}`} className="rid">{x.task_id}</Link><Link to={`/app/compliance/${x.task_id}`}><b>{x.task_title || x.task_id}</b></Link><Pill kind="bad">{lateBy(x, t)}</Pill><Pill kind="warn">{t(issueKind(x))}</Pill>{x.priority && <Pill kind={/high/i.test(x.priority) ? 'warn' : 'info'}>{x.priority}</Pill>}</div>
                      <small className="muted"><Link to={`/app/residents/${x.resident_id}`}>{name(x.resident_id)}</Link> · {t('due')} {fmtDate(x.due_date)} {String(x.due_time || '').slice(0, 5)}{isAdmin ? ` · ${staffName(x.assigned_worker_id)}` : ''}</small>
                    </div>
                    <div className="rec-acts">
                      <Link className="btn btn-ghost btn-sm" to={`/app/compliance/${x.task_id}`}>{t('viewDetails')} →</Link>
                      {isAdmin
                        ? <button className="btn btn-primary btn-sm" onClick={() => setFixing(x)}>🔧 {t('fixIt')}</button>
                        : <button className="btn btn-primary btn-sm" disabled={busy === x.task_id} onClick={() => markDone(x)}>✓ {t('markDone')}</button>}
                    </div>
                  </li>
                ))}
              </ul>
              </div>))}
            </section>
          )}
        </>
      )}
      {isAdmin && fixing && <Reassign task={fixing} onClose={() => setFixing(null)} onDone={() => { setFixing(null); flash(t('reassigned')); data.reload() }} />}
    </div>
  )
}
