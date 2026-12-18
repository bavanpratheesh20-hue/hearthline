import { useState } from 'react'
import { api } from '../lib/api'
import { useLang } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { AiResult, Field, PageHead, errText, today } from '../components/ui'

const CATS = [['Medicine', 'medicine'], ['Doctor visit', 'doctor'], ['Hospital', 'hospital'], ['Equipment', 'equipment'], ['Transport', 'transport'], ['Other', 'otherCat']]

export default function Claims() {
  const { t, lang } = useLang()
  const residents = useLoad(() => api.residents(), [])
  const blank = { resident_id: '', claim_date: today(), claim_category: 'Medicine', claim_amount: '', description: '' }
  const [f, setF] = useState(blank)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [result, setResult] = useState(null)
  const set = k => e => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr(''); setResult(null)
    try { setResult(await api.claim(f, lang)); setF(blank) } catch (ex) { setErr(errText(ex, t)) } finally { setBusy(false) }
  }

  return (
    <div className="stack">
      <PageHead title={t('fileClaim')} sub={t('claimSub')} />
      <div className="split">
        <form className="panel form" onSubmit={submit}>
          <Field label={t('resident')} wide>
            <select required value={f.resident_id} onChange={set('resident_id')}>
              <option value="">—</option>
              {(residents.data || []).map(r => <option key={r.resident_id} value={r.resident_id}>{r.full_name} ({r.resident_id})</option>)}
            </select>
          </Field>
          <Field label={t('claimDate')}><input type="date" required value={f.claim_date} onChange={set('claim_date')} /></Field>
          <Field label={t('claimCategory')}><select value={f.claim_category} onChange={set('claim_category')}>{CATS.map(([v, k]) => <option key={v} value={v}>{t(k)}</option>)}</select></Field>
          <Field label={t('amount')} wide><input type="number" min="1" step="0.01" required value={f.claim_amount} onChange={set('claim_amount')} /></Field>
          <Field label={t('description')} wide><textarea rows="4" required value={f.description} onChange={set('description')} /></Field>
          {err && <div className="alert alert-bad wide">{err}</div>}
          <div className="form-actions wide"><button className="btn btn-primary btn-lg" disabled={busy}>{busy ? t('submitting') : t('submit')}</button></div>
        </form>
        <div>{busy ? <div className="ai-card ai-wait"><span className="spinner" />{t('submitting')}</div> : result ? <AiResult data={result} /> : <div className="ai-card ai-empty"><span className="ai-badge">✦ AI</span><p className="muted">{t('claimSub')}</p></div>}</div>
      </div>
    </div>
  )
}
