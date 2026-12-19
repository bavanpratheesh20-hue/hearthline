import { useState } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { AiResult, Field, PageHead, Required, errText, nowTime, today } from '../components/ui'
import { addLog } from '../lib/localLog'

const CATS = [['Fall', 'fall'], ['Medication', 'medicationErr'], ['Behaviour', 'behaviour'], ['Injury', 'injury'], ['Illness', 'illness'], ['Other', 'otherCat']]

export default function Incidents() {
  const { t, lang } = useLang()
  const { user } = useAuth()
  const residents = useLoad(() => api.residents(), [])
  const blank = { resident_id: window.history.state?.usr?.resident_id || '', incident_date: today(), incident_time: nowTime(), category: 'Fall', location: '', description: '', reported_by: user?.full_name || '', witnesses: '', immediate_actions: '', observed_impact: '' }
  const [f, setF] = useState(blank)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [result, setResult] = useState(null)
  const [receipt, setReceipt] = useState(null)
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const needImpact = f.category === 'Fall' || f.category === 'Injury'

  async function submit(e) {
    e.preventDefault()
    const data = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim()]))
    if (data.description.length < 15) { setErr(t('minChars')); return }
    setBusy(true); setErr(''); setResult(null); setReceipt(null)
    try {
      const res = await api.incident(data, lang)
      const who = (residents.data || []).find(r => r.resident_id === data.resident_id)
      setReceipt({ text: `${who?.full_name || data.resident_id} · ${t(CATS.find(c => c[0] === data.category)?.[1] || 'otherCat')} · ${data.incident_date} ${data.incident_time}` })
      addLog({ type: 'incident', resident_id: data.resident_id, date: `${data.incident_date}T${data.incident_time}`, title: data.category })
      setResult(res); setF(blank)
    } catch (ex) { setErr(errText(ex, t)) } finally { setBusy(false) }
  }

  return (
    <div className="stack">
      <PageHead title={t('reportIncident')} sub={t('incidentSub')} />
      <div className="split">
        <form className="panel form" onSubmit={submit}>
          <Required />
          <Field label={t('resident')} wide req>
            <select required value={f.resident_id} onChange={set('resident_id')}>
              <option value="">—</option>
              {(residents.data || []).map(r => <option key={r.resident_id} value={r.resident_id}>{r.full_name} ({r.resident_id})</option>)}
            </select>
          </Field>
          <Field label={t('date')} req><input type="date" required max={today()} value={f.incident_date} onChange={set('incident_date')} /></Field>
          <Field label={t('time')} req><input type="time" required value={f.incident_time} onChange={set('incident_time')} /></Field>
          <Field label={t('category')} req><select required value={f.category} onChange={set('category')}>{CATS.map(([v, k]) => <option key={v} value={v}>{t(k)}</option>)}</select></Field>
          <Field label={t('location')} req><input required placeholder="Room 12, dining hall…" value={f.location} onChange={set('location')} /></Field>
          <Field label={t('whatHappened')} wide req><textarea rows="4" required minLength="15" value={f.description} onChange={set('description')} /></Field>
          <Field label={t('reportedBy')} req><input required value={f.reported_by} onChange={set('reported_by')} /></Field>
          <Field label={t('witnesses')} hint={t('optional')}><input value={f.witnesses} onChange={set('witnesses')} /></Field>
          <Field label={t('immediateActions')} wide req><textarea rows="2" required value={f.immediate_actions} onChange={set('immediate_actions')} /></Field>
          <Field label={t('impact')} wide req={needImpact} hint={needImpact ? t('impactHint') : t('optional')}><input required={needImpact} value={f.observed_impact} onChange={set('observed_impact')} /></Field>
          {err && <div className="alert alert-bad wide">{err}</div>}
          <div className="form-actions wide"><button className="btn btn-primary btn-lg" disabled={busy}>{busy ? t('submitting') : t('submit')}</button></div>
        </form>
        <div>{busy ? <div className="ai-card ai-wait"><span className="spinner" />{t('submitting')}</div> : result ? <AiResult data={result} receipt={receipt} /> : <div className="ai-card ai-empty"><span className="ai-badge">✦ AI</span><p className="muted">{t('incidentSub')}</p></div>}</div>
      </div>
    </div>
  )
}
