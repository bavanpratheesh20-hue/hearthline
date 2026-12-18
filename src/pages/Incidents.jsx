import { useState } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { AiResult, Field, PageHead, errText, nowTime, today } from '../components/ui'

const CATS = [['Fall', 'fall'], ['Medication', 'medicationErr'], ['Behaviour', 'behaviour'], ['Injury', 'injury'], ['Illness', 'illness'], ['Other', 'otherCat']]

export default function Incidents() {
  const { t, lang } = useLang()
  const { user } = useAuth()
  const residents = useLoad(() => api.residents(), [])
  const blank = { resident_id: '', incident_date: today(), incident_time: nowTime(), category: 'Fall', location: '', description: '', reported_by: user?.full_name || '', witnesses: '', immediate_actions: '', observed_impact: '' }
  const [f, setF] = useState(blank)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [result, setResult] = useState(null)
  const set = k => e => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr(''); setResult(null)
    try { setResult(await api.incident(f, lang)); setF(blank) } catch (ex) { setErr(errText(ex, t)) } finally { setBusy(false) }
  }

  return (
    <div className="stack">
      <PageHead title={t('reportIncident')} sub={t('incidentSub')} />
      <div className="split">
        <form className="panel form" onSubmit={submit}>
          <Field label={t('resident')} wide>
            <select required value={f.resident_id} onChange={set('resident_id')}>
              <option value="">—</option>
              {(residents.data || []).map(r => <option key={r.resident_id} value={r.resident_id}>{r.full_name} ({r.resident_id})</option>)}
            </select>
          </Field>
          <Field label={t('date')}><input type="date" required value={f.incident_date} onChange={set('incident_date')} /></Field>
          <Field label={t('time')}><input type="time" required value={f.incident_time} onChange={set('incident_time')} /></Field>
          <Field label={t('category')}><select value={f.category} onChange={set('category')}>{CATS.map(([v, k]) => <option key={v} value={v}>{t(k)}</option>)}</select></Field>
          <Field label={t('location')}><input required value={f.location} onChange={set('location')} /></Field>
          <Field label={t('whatHappened')} wide><textarea rows="4" required value={f.description} onChange={set('description')} /></Field>
          <Field label={t('reportedBy')}><input required value={f.reported_by} onChange={set('reported_by')} /></Field>
          <Field label={t('witnesses')} hint={t('optional')}><input value={f.witnesses} onChange={set('witnesses')} /></Field>
          <Field label={t('immediateActions')} wide><textarea rows="2" value={f.immediate_actions} onChange={set('immediate_actions')} /></Field>
          <Field label={t('impact')} wide hint={t('optional')}><input value={f.observed_impact} onChange={set('observed_impact')} /></Field>
          {err && <div className="alert alert-bad wide">{err}</div>}
          <div className="form-actions wide"><button className="btn btn-primary btn-lg" disabled={busy}>{busy ? t('submitting') : t('submit')}</button></div>
        </form>
        <div>{busy ? <div className="ai-card ai-wait"><span className="spinner" />{t('submitting')}</div> : result ? <AiResult data={result} /> : <div className="ai-card ai-empty"><span className="ai-badge">✦ AI</span><p className="muted">{t('incidentSub')}</p></div>}</div>
      </div>
    </div>
  )
}
