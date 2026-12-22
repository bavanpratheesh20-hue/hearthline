import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang, locale, pick } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import EditRecord, { editedNote } from '../components/EditRecord'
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
  const [tab, setTab] = useState(window.history.state?.usr?.list || isAdmin && !window.history.state?.usr?.open && !window.history.state?.usr?.resident_id ? 'list' : 'report')
  const listName = isAdmin ? t('allIncidents') : t('myReports')
  return (
    <div className="stack">
      <PageHead title={tab === 'list' ? listName : t('reportIncident')} sub={tab === 'list' ? (isAdmin ? t('allIncidentsSub') : t('myReportsSub')) : t('incidentSub')} />
      <div className="tabs">
        <button className={tab === 'list' ? 'on' : ''} onClick={() => setTab('list')}>{listName}</button>
        <button className={tab === 'report' ? 'on' : ''} onClick={() => setTab('report')}>＋ {t('reportIncident')}</button>
      </div>
      {tab === 'list' ? <AllIncidents /> : <ReportForm />}
    </div>
  )
}

// Voice input via the browser's speech recognition (Chrome/Edge). Hidden where unsupported. 0 credits.
const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
// One short recognition per phrase, auto-restarted until the user taps stop, so long speech never gets cut or overwritten.
function MicArea({ lang, value, onChange, ...props }) {
  const [on, setOn] = useState(false)
  const st = useRef({})
  const stop = () => { st.current.live = false; st.current.r?.stop() }
  // Keep every finished piece of speech; only the piece still being heard is replaced on each update.
  // Android repeats earlier words inside one result list, so there we keep just the newest piece per session.
  const android = /Android/i.test(navigator.userAgent)
  const listen = () => {
    const r = new SR(); r.lang = locale(lang); r.interimResults = true; r.continuous = !android; r.maxAlternatives = 1
    let said = ''
    r.onresult = e => {
      if (android) said = e.results[e.results.length - 1][0].transcript.trim()
      else { let all = ''; for (let i = 0; i < e.results.length; i++) all += ' ' + e.results[i][0].transcript; said = all.replace(/\s+/g, ' ').trim() }
      onChange((st.current.text + ' ' + said).trim())
    }
    r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') stop() }
    r.onend = () => {
      if (said) st.current.text = (st.current.text + ' ' + said).trim()
      said = ''
      if (st.current.live) setTimeout(() => { if (!st.current.live) return; try { listen() } catch { stop(); setOn(false) } }, 150)
      else { onChange(st.current.text); setOn(false) }
    }
    st.current.r = r; r.start()
  }
  const toggle = () => { if (on) return stop(); st.current = { live: true, text: (value || '').trim() }; setOn(true); listen() }
  return (
    <div className="mic-area">
      <textarea value={value} onChange={onChange} {...props} />
      {SR && <button type="button" className={`mic-btn ${on ? 'on' : ''}`} onClick={toggle} title={on ? pick(lang, { en: 'Stop', ta: 'நிறுத்து', hi: 'रोकें' }) : pick(lang, { en: 'Speak', ta: 'பேசுங்கள்', hi: 'बोलें' })} aria-label="mic">{on ? <span className="mic-bars"><i /><i /><i /></span> : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4" /></svg>}</button>}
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
    if (new Date(`${data.incident_date}T${data.incident_time}`) > new Date()) { setErr(t('futureTime')); return }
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
        <Field label={t('whatHappened')} wide req><MicArea rows="4" required minLength="15" lang={lang} value={f.description} onChange={v => setF(x => ({ ...x, description: typeof v === 'string' ? v : v.target.value }))} /></Field>
        <Field label={t('reportedBy')} req><input required value={f.reported_by} onChange={set('reported_by')} /></Field>
        <Field label={t('witnesses')} hint={t('optional')}><input value={f.witnesses} onChange={set('witnesses')} /></Field>
        <Field label={t('immediateActions')} wide req><MicArea rows="2" required lang={lang} value={f.immediate_actions} onChange={v => setF(x => ({ ...x, immediate_actions: typeof v === 'string' ? v : v.target.value }))} /></Field>
        <Field label={t('impact')} wide req={needImpact} hint={needImpact ? t('impactHint') : t('optional')}><MicArea required={needImpact} rows="2" lang={lang} value={f.observed_impact} onChange={v => setF(x => ({ ...x, observed_impact: typeof v === 'string' ? v : v.target.value }))} /></Field>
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
  const [editing, setEditing] = useState(null)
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
                <ul className="rec-list">{editing && <EditRecord kind="incident" rec={editing} onClose={() => setEditing(null)} onSaved={list.reload} />}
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
                  {isAdmin && <button className="btn btn-ghost btn-sm" onClick={() => setEditing(x)}>Edit</button>}{editedNote(x) && <small className="muted">{editedNote(x)}</small>}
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
