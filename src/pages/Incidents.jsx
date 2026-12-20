import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { ErrorBox, Field, Loading, PageHead, Pill, Required, errText, nowTime, today, fmtDate } from '../components/ui'
import Triage from '../components/Triage'
import { addLog } from '../lib/localLog'
import { SEVERITY, getReview, saveReview, sevOf, isMine } from '../lib/reviews'

const CATS = [['Fall', 'fall'], ['Medication', 'medicationErr'], ['Behaviour', 'behaviour'], ['Injury', 'injury'], ['Illness', 'illness'], ['Other', 'otherCat']]
const catKey = v => CATS.find(c => c[0] === v)?.[1] || 'otherCat'
const STATUS = [['Open', 'stOpen', 'warn'], ['Reviewed', 'stReviewed', 'info'], ['Closed', 'stClosed', 'ok']]

// Caregivers and admins report incidents. Only the admin sees the all-incidents list.
export default function Incidents() {
  const { t } = useLang()
  const { isAdmin } = useAuth()
  const [tab, setTab] = useState(isAdmin && !window.history.state?.usr?.open && !window.history.state?.usr?.resident_id ? 'list' : 'report')
  const listName = isAdmin ? t('allIncidents') : t('myReports')
  return (
    <div className="stack">
      <PageHead title={tab === 'list' ? listName : t('reportIncident')} sub={tab === 'list' ? (isAdmin ? t('allIncidentsSub') : t('myReportsSub')) : t('incidentSub')} />
      <div className="tabs">
        <button className={tab === 'list' ? 'on' : ''} onClick={() => setTab('list')}>☰ {listName}</button>
        <button className={tab === 'report' ? 'on' : ''} onClick={() => setTab('report')}>＋ {t('reportIncident')}</button>
      </div>
      {tab === 'list' ? <AllIncidents /> : <ReportForm />}
    </div>
  )
}

// Voice input via the browser's speech recognition (Chrome/Edge). Hidden where unsupported. 0 credits.
const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
function MicButton({ lang, onText }) {
  const [on, setOn] = useState(null)
  const [live, setLive] = useState('')
  if (!SR) return null
  const ta = lang === 'ta'
  const toggle = () => {
    if (on) { on.stop(); return }
    const r = new SR(); r.lang = ta ? 'ta-IN' : 'en-IN'; r.interimResults = true; r.continuous = true
    r.onresult = e => {
      let fin = '', mid = ''
      for (let i = e.resultIndex; i < e.results.length; i++) (e.results[i].isFinal ? (fin += e.results[i][0].transcript + ' ') : (mid += e.results[i][0].transcript))
      if (fin.trim()) onText(fin.trim())
      setLive(mid)
    }
    r.onend = r.onerror = () => { setOn(null); setLive('') }
    r.start(); setOn(r)
  }
  return (
    <div className="mic-wrap">
      <button type="button" className={`mic-btn ${on ? 'on' : ''}`} onClick={toggle} aria-label="mic">
        <span className="mic-ic">{on ? '⏹' : '🎤'}</span>{on ? (ta ? 'கேட்கிறது… நிறுத்த தட்டவும்' : 'Listening… tap to stop') : (ta ? 'பேசுங்கள்' : 'Speak')}
        {on && <span className="mic-bars"><i /><i /><i /><i /><i /></span>}
      </button>
      {on && <p className="mic-live">{live ? <>{live.split(' ').map((w, i) => <span key={i + w} className="mic-word">{w} </span>)}</> : <em>{ta ? 'பேசத் தொடங்குங்கள்…' : 'Start speaking…'}</em>}</p>}
    </div>
  )
}

function ReportForm() {
  const { t, lang } = useLang()
  const { user } = useAuth()
  const residents = useLoad(() => api.residents(), [])
  const blank = { resident_id: window.history.state?.usr?.resident_id || '', incident_date: today(), incident_time: nowTime(), category: 'Fall', severity: '', location: '', description: '', reported_by: user?.full_name || '', witnesses: '', immediate_actions: '', observed_impact: '' }
  const [f, setF] = useState(blank)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [result, setResult] = useState(null)
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const needImpact = f.category === 'Fall' || f.category === 'Injury'

  async function submit(e) {
    e.preventDefault()
    const data = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim()]))
    if (!data.severity) { setErr(t('pickSeverity')); return }
    if (data.description.length < 15) { setErr(t('minChars')); return }
    setBusy(true); setErr(''); setResult(null)
    try {
      const res = await api.incident(data, lang)
      const who = (residents.data || []).find(r => r.resident_id === data.resident_id)
      const receipt = { text: `${who?.full_name || data.resident_id} · ${t(catKey(data.category))} · ${t(sevOf(data.severity).k)} · ${data.incident_date} ${data.incident_time}` }
      addLog({ type: 'incident', resident_id: data.resident_id, date: `${data.incident_date}T${data.incident_time}`, title: data.category })
      setResult({ res, severity: data.severity, receipt }); setF(blank)
    } catch (ex) { setErr(errText(ex, t)) } finally { setBusy(false) }
  }

  return (
    <div className="split">
      <form className="panel form" onSubmit={submit}>
        <Required />
        <Field label={t('resident')} wide req>
          <select required value={f.resident_id} onChange={set('resident_id')}>
            <option value="">—</option>
            {(residents.data || []).map(r => <option key={r.resident_id} value={r.resident_id}>{r.full_name} ({r.resident_id})</option>)}
          </select>
        </Field>
        <div className="field wide">
          <span>{t('severity')}<i className="req" aria-hidden="true"> *</i></span>
          <div className="sev-cards" role="radiogroup" aria-label={t('severity')}>
            {SEVERITY.map(s => (
              <button type="button" key={s.v} role="radio" aria-checked={f.severity === s.v} className={`sev-card ${s.kind} ${f.severity === s.v ? 'on' : ''}`} onClick={() => setF({ ...f, severity: s.v })}>
                <b>{t(s.k)}</b><small>{t(s.hint)}</small>
              </button>
            ))}
          </div>
        </div>
        <Field label={t('date')} req><input type="date" required max={today()} value={f.incident_date} onChange={set('incident_date')} /></Field>
        <Field label={t('time')} req><input type="time" required value={f.incident_time} onChange={set('incident_time')} /></Field>
        <Field label={t('category')} req><select required value={f.category} onChange={set('category')}>{CATS.map(([v, k]) => <option key={v} value={v}>{t(k)}</option>)}</select></Field>
        <Field label={t('location')} req><input required placeholder={t('locPlaceholder')} value={f.location} onChange={set('location')} /></Field>
        <Field label={t('whatHappened')} wide req><textarea rows="4" required minLength="15" value={f.description} onChange={set('description')} /><MicButton lang={lang} onText={txt => setF(v => ({ ...v, description: (v.description ? v.description + ' ' : '') + txt }))} /></Field>
        <Field label={t('reportedBy')} req><input required value={f.reported_by} onChange={set('reported_by')} /></Field>
        <Field label={t('witnesses')} hint={t('optional')}><input value={f.witnesses} onChange={set('witnesses')} /></Field>
        <Field label={t('immediateActions')} wide req><textarea rows="2" required value={f.immediate_actions} onChange={set('immediate_actions')} /></Field>
        <Field label={t('impact')} wide req={needImpact} hint={needImpact ? t('impactHint') : t('optional')}><input required={needImpact} value={f.observed_impact} onChange={set('observed_impact')} /></Field>
        {err && <div className="alert alert-bad wide">{err}</div>}
        <div className="form-actions wide"><button className="btn btn-primary btn-lg" disabled={busy}>{busy ? t('submitting') : t('submit')}</button></div>
      </form>
      <div>{busy ? <div className="ai-card ai-wait"><span className="spinner" />{t('submitting')}</div> : result ? <Triage data={result.res} severity={result.severity} receipt={result.receipt} /> : <div className="ai-card ai-empty"><span className="ai-badge">✦ AI</span><p className="muted">{t('triageEmpty')}</p></div>}</div>
    </div>
  )
}

function AllIncidents() {
  const { t } = useLang()
  const { user, isAdmin } = useAuth()
  const list = useLoad(() => Promise.all([api.incidents(), api.residents()]), [])
  const [fc, setFc] = useState(''), [fs, setFs] = useState(''), [fr, setFr] = useState(''), [fst, setFst] = useState(isAdmin ? 'Open' : '')
  const [, bump] = useState(0)
  const [all, residents] = list.data || [[], []]
  const rows = isAdmin ? all : all.filter(x => isMine(x, user))
  const name = id => residents.find(r => r.resident_id === id)?.full_name || id
  const status = x => getReview(x.incident_id, x)?.status || 'Open'
  const sorted = useMemo(() => [...rows].sort((a, b) => String(b.created_at || b.incident_date).localeCompare(String(a.created_at || a.incident_date))), [rows])
  const shown = sorted.filter(x => (!fc || x.category === fc) && (!fs || x.severity === fs) && (!fr || x.resident_id === fr) && (!fst || status(x) === fst))
  const count = s => rows.filter(x => status(x) === s).length
  const [err, setErr] = useState(null)
  const [saving, setSaving] = useState('')
  const mark = async (x, s) => { if (saving) return; setErr(null); setSaving(x.incident_id); try { await saveReview('incident', x.incident_id, s, user?.full_name); bump(n => n + 1) } catch (e) { setErr(e) } finally { setSaving('') } }

  if (list.loading) return <Loading />
  if (list.error) return <ErrorBox error={list.error} onRetry={list.reload} />
  return (
    <>
      <ErrorBox error={err} />
      <div className="mini-stats">
        {STATUS.map(([s, k, kind]) => <button key={s} className={`mini-stat ${kind} ${fst === s ? 'on' : ''}`} onClick={() => setFst(fst === s ? '' : s)}><b>{count(s)}</b><small>{t(k)}</small></button>)}
      </div>
      <div className="list-filters panel">
        <select value={fc} onChange={e => setFc(e.target.value)} aria-label={t('category')}><option value="">{t('category')}: {t('tf_all')}</option>{CATS.map(([v, k]) => <option key={v} value={v}>{t(k)}</option>)}</select>
        <select value={fs} onChange={e => setFs(e.target.value)} aria-label={t('severity')}><option value="">{t('severity')}: {t('tf_all')}</option>{SEVERITY.map(s => <option key={s.v} value={s.v}>{t(s.k)}</option>)}</select>
        <select value={fr} onChange={e => setFr(e.target.value)} aria-label={t('resident')}><option value="">{t('resident')}: {t('tf_all')}</option>{residents.filter(r => rows.some(x => x.resident_id === r.resident_id)).map(r => <option key={r.resident_id} value={r.resident_id}>{r.full_name}</option>)}</select>
        <select value={fst} onChange={e => setFst(e.target.value)} aria-label={t('status')}><option value="">{t('status')}: {t('tf_all')}</option>{STATUS.map(([s, k]) => <option key={s} value={s}>{t(k)}</option>)}</select>
      </div>
      {shown.length === 0 ? <p className="panel empty">{t('noMatchList')}</p> : (
        <ul className="rec-list">
          {shown.map((x, i) => {
            const sev = sevOf(x.severity), st = status(x), S = STATUS.find(s => s[0] === st)
            return (
              <li key={x.incident_id || i} className={`rec panel rise sev-edge-${sev?.kind || 'none'}`} style={{ '--i': Math.min(i, 10) }}>
                <div className="rec-main">
                  <div className="rec-top">
                    <Link to={`/app/incidents/${x.incident_id}`} className="rid">{x.incident_id}</Link>
                    <Link to={`/app/incidents/${x.incident_id}`}><b>{t(catKey(x.category))}</b></Link>
                    {sev && <Pill kind={sev.kind}>{t(sev.k)}</Pill>}
                    <Pill kind={S[2]}>{t(S[1])}</Pill>
                  </div>
                  <p>{x.description}</p>
                  <small className="muted"><Link to={`/app/residents/${x.resident_id}`}>{name(x.resident_id)}</Link> · {x.location || '—'} · {fmtDate(x.incident_date)} {String(x.incident_time || '').slice(0, 5)}{x.reported_by ? ` · ${t('reportedBy')}: ${x.reported_by}` : ''}</small>
                </div>
                <div className="rec-acts">
                  <Link className="btn btn-ghost btn-sm" to={`/app/incidents/${x.incident_id}`}>{t('viewDetails')} →</Link>
                  {isAdmin && <>{st !== 'Reviewed' && st !== 'Closed' && <button className="btn btn-soft btn-sm" disabled={!!saving} onClick={() => mark(x, 'Reviewed')}>✓ {t('markReviewed')}</button>}
                  {st !== 'Closed' ? <button className="btn btn-ghost btn-sm" disabled={!!saving} onClick={() => mark(x, 'Closed')}>{t('closeIt')}</button>
                    : <button className="btn btn-ghost btn-sm" disabled={!!saving} onClick={() => mark(x, 'Open')}>{t('reopen')}</button>}</>}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
