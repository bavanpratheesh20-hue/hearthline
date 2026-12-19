import { useState } from 'react'
import { api } from '../lib/api'
import { useLang } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { AiResult, Field, PageHead, Required, errText, today } from '../components/ui'
import { addLog } from '../lib/localLog'

const CATS = [['Medicine', 'medicine'], ['Doctor visit', 'doctor'], ['Hospital', 'hospital'], ['Equipment', 'equipment'], ['Transport', 'transport'], ['Other', 'otherCat']]

export default function Claims() {
  const { t, lang } = useLang()
  const residents = useLoad(() => api.residents(), [])
  const blank = { resident_id: window.history.state?.usr?.resident_id || '', claim_date: today(), claim_category: 'Medicine', claim_amount: '', description: '' }
  const [f, setF] = useState(blank)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [result, setResult] = useState(null)
  const [receipt, setReceipt] = useState(null)
  const set = k => e => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    const data = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, String(v).trim()]))
    if (data.description.length < 15) { setErr(t('minChars')); return }
    setBusy(true); setErr(''); setResult(null); setReceipt(null)
    try {
      const res = await api.claim(data, lang)
      const who = (residents.data || []).find(r => r.resident_id === data.resident_id)
      setReceipt({ text: `${who?.full_name || data.resident_id} · ${t(CATS.find(c => c[0] === data.claim_category)?.[1] || 'otherCat')} · ₹${data.claim_amount} · ${data.claim_date}` })
      addLog({ type: 'claim', resident_id: data.resident_id, date: data.claim_date, title: `${data.claim_category} ₹${data.claim_amount}` })
      setResult(res); setF(blank)
    } catch (ex) { setErr(errText(ex, t)) } finally { setBusy(false) }
  }

  return (
    <div className="stack">
      <PageHead title={t('fileClaim')} sub={t('claimSub')} />
      <div className="split">
        <form className="panel form" onSubmit={submit}>
          <Required />
          <Field label={t('resident')} wide req>
            <select required value={f.resident_id} onChange={set('resident_id')}>
              <option value="">—</option>
              {(residents.data || []).map(r => <option key={r.resident_id} value={r.resident_id}>{r.full_name} ({r.resident_id})</option>)}
            </select>
          </Field>
          <Field label={t('claimDate')} req><input type="date" required max={today()} value={f.claim_date} onChange={set('claim_date')} /></Field>
          <Field label={t('claimCategory')} req><select required value={f.claim_category} onChange={set('claim_category')}>{CATS.map(([v, k]) => <option key={v} value={v}>{t(k)}</option>)}</select></Field>
          <Field label={t('amount')} wide req><input type="number" min="1" max="500000" step="0.01" required value={f.claim_amount} onChange={set('claim_amount')} /></Field>
          <Field label={t('description')} wide req><textarea rows="4" required minLength="15" value={f.description} onChange={set('description')} /></Field>
          {err && <div className="alert alert-bad wide">{err}</div>}
          <div className="form-actions wide"><button className="btn btn-primary btn-lg" disabled={busy}>{busy ? t('submitting') : t('submit')}</button></div>
        </form>
        <div>{busy ? <div className="ai-card ai-wait"><span className="spinner" />{t('submitting')}</div> : result ? <AiResult data={result} receipt={receipt} /> : <div className="ai-card ai-empty"><span className="ai-badge">✦ AI</span><p className="muted">{t('claimSub')}</p></div>}</div>
      </div>
    </div>
  )
}
