// Click-through detail pages: one incident, one claim, one overdue compliance item.
// Admin = master control (sees everything, reviews). Caregiver = only what they filed, view-only.
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { ErrorBox, Loading, Pill, Toast } from '../components/ui'
import Triage from '../components/Triage'
import { claimStatus, getReview, saveReview, sevOf, isMine } from '../lib/reviews'
import { loadTasks, isOpen, isOverdue, staffName } from '../lib/tasks'
import { Reassign } from './Tasks'

const fmt = at => (at ? new Date(at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '')
const rupee = n => `₹${Number(n || 0).toLocaleString('en-IN')}`
const ST = { Open: ['stOpen', 'warn'], Reviewed: ['stReviewed', 'info'], Closed: ['stClosed', 'ok'], Pending: ['stPending', 'warn'], Returned: ['stReturned', 'bad'], Checked: ['stChecked', 'info'], Sent: ['stSent', 'ok'], Approved: ['stChecked', 'info'], Rejected: ['stReturned', 'bad'] }
export const REJECT_REASONS = ['rj_receipt', 'rj_amount', 'rj_cover', 'rj_dup', 'rj_details', 'rj_other']

// Stops a second click while a review is saving (saves credits).
let saving = false
const once = fn => async (...a) => { if (saving) return; saving = true; try { await fn(...a) } finally { saving = false } }

function Row({ k, v }) { return v ? <div className="dt-row"><span>{k}</span><b>{v}</b></div> : null }

function History({ first, review }) {
  const { t } = useLang()
  const steps = [first, ...(review?.history || [])]
  return (
    <section className="panel">
      <h2 className="sec-title">{t('historyTitle')}</h2>
      <ol className="dt-hist">
        {steps.map((s, i) => <li key={i}><b>{t(ST[s.status]?.[0] || 'submittedWord')}</b> {s.by ? `${t('byWord')} ${s.by}` : ''} <small className="muted">{fmt(s.at)}</small>{s.reason && <div className="muted">{t('reasonWord')}: {s.reason}</div>}</li>)}
      </ol>
    </section>
  )
}

function Shell({ back, backTo, children }) {
  return <div className="stack dt-page"><Link to={backTo} className="back-link">← {back}</Link>{children}</div>
}

export function IncidentDetail() {
  const { id } = useParams()
  const { t } = useLang()
  const { user, isAdmin } = useAuth()
  const q = useLoad(() => Promise.all([api.incidents(), api.residents()]), [id])
  const [, bump] = useState(0)
  const [err, setErr] = useState(null)
  if (q.loading) return <Loading />
  if (q.error) return <ErrorBox error={q.error} onRetry={q.reload} />
  const [rows, residents] = q.data
  const x = rows.find(r => r.incident_id === id)
  const back = isAdmin ? t('allIncidents') : t('myReports')
  if (!x || (!isAdmin && !isMine(x, user))) return <Shell back={back} backTo="/app/incidents"><p className="panel empty">{t('notFoundOrNotYours')}</p></Shell>
  const rv = getReview(x.incident_id, x), st = rv?.status || 'Open', sev = sevOf(x.severity)
  const res = residents.find(r => r.resident_id === x.resident_id)
  const mark = once(async s => { setErr(null); try { await saveReview('incident', x.incident_id, s, user?.full_name, '', x); bump(n => n + 1) } catch (e) { setErr(e) } })
  return (
    <Shell back={back} backTo="/app/incidents">
      <section className={`panel dt-head sev-edge-${sev?.kind || 'none'}`}>
        <div><span className="rid">{x.incident_id}</span><h1>{x.category} · {res?.full_name || x.resident_id}</h1>
          <div className="rec-top">{sev && <Pill kind={sev.kind}>{t(sev.k)}</Pill>}<Pill kind={ST[st][1]}>{t(ST[st][0])}</Pill></div></div>
        {isAdmin && <div className="rec-acts">
          {st === 'Open' && <button className="btn btn-soft" onClick={() => mark('Reviewed')}>✓ {t('markReviewed')}</button>}
          {st !== 'Closed' ? <button className="btn btn-primary" onClick={() => mark('Closed')}>{t('closeIt')}</button> : <button className="btn btn-ghost" onClick={() => mark('Open')}>{t('reopen')}</button>}
        </div>}
      </section>
      <ErrorBox error={err} />
      <div className="dt-grid">
        <div className="stack">
          <section className="panel">
            <Row k={t('resident')} v={<Link to={`/app/residents/${x.resident_id}`}>{res?.full_name || x.resident_id}</Link>} />
            <Row k={t('date')} v={`${x.incident_date} ${String(x.incident_time || '').slice(0, 5)}`} />
            <Row k={t('location')} v={x.location} />
            <Row k={t('reportedBy')} v={x.reported_by} />
            <Row k={t('witnesses')} v={x.witnesses} />
            <h2 className="sec-title">{t('whatHappened')}</h2><p>{x.description}</p>
            {x.immediate_actions && <><h2 className="sec-title">{t('immediateActions')}</h2><p>{x.immediate_actions}</p></>}
            {x.observed_impact && <><h2 className="sec-title">{t('impact')}</h2><p>{x.observed_impact}</p></>}
          </section>
        </div>
        <div className="stack">
          {x.ai_summary ? <Triage data={x} severity={x.severity} /> : <div className="ai-card ai-empty"><span className="ai-badge">✦ AI</span><p className="muted">{t('noAiSaved')}</p></div>}
          <History first={{ status: 'Reported', by: x.reported_by, at: x.created_at || `${x.incident_date}T${x.incident_time || '00:00'}` }} review={rv} />
        </div>
      </div>
    </Shell>
  )
}

export function ClaimDetail() {
  const { id } = useParams()
  const { t } = useLang()
  const { user, isAdmin } = useAuth()
  const q = useLoad(() => Promise.all([api.claims(), api.residents()]), [id])
  const [, bump] = useState(0)
  const [err, setErr] = useState(null)
  const [rej, setRej] = useState(window.history.state?.usr?.reject ? 'rj_receipt' : '')
  const [note, setNote] = useState('')
  if (q.loading) return <Loading />
  if (q.error) return <ErrorBox error={q.error} onRetry={q.reload} />
  const [rows, residents] = q.data
  const x0 = rows.find(r => r.claim_id === id)
  // The database keeps a claim's AI summary in review_summary.
  const x = x0 && { ...x0, ai_summary: x0.ai_summary || x0.review_summary }
  const back = isAdmin ? t('allClaims') : t('myClaims')
  if (!x || (!isAdmin && !isMine(x, user))) return <Shell back={back} backTo="/app/claims"><p className="panel empty">{t('notFoundOrNotYours')}</p></Shell>
  const rv = getReview(x.claim_id, x), st = claimStatus(x)
  const res = residents.find(r => r.resident_id === x.resident_id)
  const mark = once(async (s, reason) => { setErr(null); try { await saveReview('claim', x.claim_id, s, user?.full_name, reason, x); setRej(''); bump(n => n + 1) } catch (e) { setErr(e) } })
  const reason = rej === 'rj_other' ? note.trim() || t('rj_other') : t(rej)
  return (
    <Shell back={back} backTo="/app/claims">
      <section className="panel dt-head">
        <div><span className="rid">{x.claim_id}</span><h1>{rupee(x.claim_amount)} · {x.claim_category}</h1>
          <div className="rec-top"><Pill kind={ST[st][1]}>{t(ST[st][0])}</Pill>{st === 'Returned' && rv?.reason && <span className="muted">{rv.reason}</span>}</div></div>
        {isAdmin && <div className="rec-acts">
          {st === 'Pending' ? <>
            <button className="btn btn-ok" onClick={() => mark('Checked')}>✓ {t('markChecked')}</button>
            <button className="btn btn-ghost" onClick={() => setRej(rej ? '' : 'rj_receipt')}>{t('sendBack')}</button>
          </> : <>
            {st === 'Checked' && <button className="btn btn-primary" onClick={() => mark('Sent')}>{t('markSent')}</button>}
            <button className="btn btn-ghost" onClick={() => mark(st === 'Sent' ? 'Checked' : 'Pending')}>↺ {t(st === 'Returned' ? 'checkAgain' : 'undoDecision')}</button>
          </>}
        </div>}
      </section>
      {isAdmin && rej && st === 'Pending' && (
        <section className="panel form">
          <label className="field wide"><span>{t('rejectWhy')}</span>
            <select value={rej} onChange={e => setRej(e.target.value)}>{REJECT_REASONS.map(k => <option key={k} value={k}>{t(k)}</option>)}</select></label>
          {rej === 'rj_other' && <label className="field wide"><span>{t('note')}</span><input value={note} onChange={e => setNote(e.target.value)} /></label>}
          <div className="form-actions wide"><button className="btn btn-primary" onClick={() => mark('Returned', reason)}>{t('confirmReject')}</button></div>
        </section>
      )}
      <p className="muted small">{t(`cl_${st}`)}</p>
      <ErrorBox error={err} />
      <div className="dt-grid">
        <div className="stack">
          <section className="panel">
            <Row k={t('amount')} v={rupee(x.claim_amount)} />
            <Row k={t('claimCategory')} v={x.claim_category} />
            <Row k={t('resident')} v={<Link to={`/app/residents/${x.resident_id}`}>{res?.full_name || x.resident_id}</Link>} />
            <Row k={t('submittedBy')} v={x.submitted_by} />
            <Row k={t('claimDate')} v={x.claim_date} />
            <h2 className="sec-title">{t('description')}</h2><p>{x.description}</p>
          </section>
        </div>
        <div className="stack">
          <section className={`ai-card${x.ai_summary ? '' : ' ai-empty'}`}>
            <div className="ai-head"><span className="ai-badge">✦ AI</span><h3>{t('aiSummary')}</h3></div>
            {x.ai_summary ? <dl className="ai-list">
              <dd className="ai-text">{x.ai_summary}</dd>
              {x.review_recommendation && <><dt>{t('aiRecommendation')}</dt><dd>{x.review_recommendation}</dd></>}
              {x.potential_issues && !/^none/i.test(x.potential_issues) && <><dt>{t('flagged')}</dt><dd>{x.potential_issues}</dd></>}
              {x.missing_information && !/^none/i.test(x.missing_information) && <><dt>{t('missingInfo')}</dt><dd>{x.missing_information}</dd></>}
            </dl> : <p className="muted">{t('noAiSaved')}</p>}
          </section>
          <History first={{ status: 'Filed', by: x.submitted_by, at: x.created_at || x.claim_date }} review={rv} />
        </div>
      </div>
    </Shell>
  )
}

export const issueKind = x => /medic|insulin|tablet|dose/i.test(x.task_title || '') ? 'ik_med' : /check|bp|sugar|pressure|round/i.test(x.task_title || '') ? 'ik_check' : 'ik_care'
export const lateText = (x, t) => {
  const h = Math.max(1, Math.round((Date.now() - new Date(`${x.due_date}T${x.due_time || '23:59'}`)) / 36e5))
  return h < 24 ? `${h} ${t('tk_h')} ${t('tk_late')}` : `${Math.floor(h / 24)} ${t('tk_d')} ${t('tk_late')}`
}

export function ComplianceDetail() {
  const { id } = useParams()
  const { t } = useLang()
  const nav = useNavigate()
  const { user, isAdmin } = useAuth()
  const q = useLoad(() => Promise.all([loadTasks(user, isAdmin), api.residents()]), [id])
  const [fixing, setFixing] = useState(false)
  const [toast, setToast] = useState('')
  if (q.loading) return <Loading />
  if (q.error) return <ErrorBox error={q.error} onRetry={q.reload} />
  const [tasks, residents] = q.data
  const x = tasks.find(r => r.task_id === id)
  if (!x) return <Shell back={t('complianceTitle')} backTo="/app/compliance"><p className="panel empty">{t('notFoundOrNotYours')}</p></Shell>
  const res = residents.find(r => r.resident_id === x.resident_id), ik = issueKind(x), late = isOverdue(x)
  const done = async () => { try { await api.updateTask(x.task_id, 'Completed'); nav('/app/compliance') } catch { setToast(t('error')) } }
  return (
    <Shell back={t('complianceTitle')} backTo="/app/compliance">
      <Toast msg={toast} />
      <section className={`panel dt-head sev-edge-${late ? 'bad' : 'ok'}`}>
        <div><span className="rid">{x.task_id}</span><h1>{x.task_title}</h1>
          <div className="rec-top">{late ? <Pill kind="bad">{lateText(x, t)}</Pill> : <Pill kind="ok">{x.status}</Pill>}<Pill kind="warn">{t(ik)}</Pill>{x.priority && <Pill kind="info">{x.priority}</Pill>}</div></div>
        {isOpen(x) && <div className="rec-acts">
          {isAdmin && <button className="btn btn-soft" onClick={() => setFixing(true)}>{t('reassign')}</button>}
          <button className="btn btn-primary" onClick={done}>✓ {t('markDone')}</button>
        </div>}
      </section>
      <div className="dt-grid">
        <section className="panel">
          <Row k={t('resident')} v={<Link to={`/app/residents/${x.resident_id}`}>{res?.full_name || x.resident_id}</Link>} />
          <Row k={t('assignedCaregiver')} v={staffName(x.assigned_worker_id)} />
          <Row k={t('due')} v={`${x.due_date} ${String(x.due_time || '').slice(0, 5)}`} />
          {res?.known_allergies && !/none/i.test(res.known_allergies) && <Row k="⚠" v={res.known_allergies} />}
        </section>
        <div className="stack">
          <div className="alert alert-warn">{t('whyMatters')}: {t(ik + '_why')}</div>
          {isAdmin && fixing && <Reassign task={x} onClose={() => setFixing(false)} onDone={() => { setFixing(false); nav('/app/compliance') }} />}
        </div>
      </div>
    </Shell>
  )
}
