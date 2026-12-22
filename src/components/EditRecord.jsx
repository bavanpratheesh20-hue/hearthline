import { useState } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { Field, Modal, errText } from './ui'
import { useLang } from '../lib/i18n'

// Admin-only edit for an incident or claim, straight to Supabase (admin-only RLS, 0 credits).
const FIELDS = {
  incident: [['category', 'Category'], ['severity', 'Severity'], ['location', 'Location'], ['description', 'What happened', 1], ['immediate_actions', 'Immediate actions', 1], ['observed_impact', 'Observed impact', 1], ['witnesses', 'Witnesses']],
  claim: [['claim_category', 'Category'], ['claim_amount', 'Amount (₹)'], ['claim_date', 'Date'], ['description', 'Description', 1]],
}
// Fixed choices, so an edit can't create a category or severity the charts and filters don't know.
const CHOICES = {
  category: ['Fall', 'Medication', 'Behaviour', 'Injury', 'Illness', 'Other'], severity: ['Low', 'Medium', 'High', 'Critical'],
  claim_category: ['Medicine', 'Doctor visit', 'Hospital', 'Equipment', 'Transport', 'Other'],
}
const TYPE = { claim_amount: { type: 'number', min: '1', max: '500000', step: '0.01', required: true }, claim_date: { type: 'date', required: true } }
export const editedNote = x => x.edited_at ? `Edited by ${x.edited_by || 'Admin'} on ${new Date(x.edited_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : ''

export default function EditRecord({ kind, rec, onClose, onSaved }) {
  const { user } = useAuth()
  const { t } = useLang()
  const id = kind === 'incident' ? rec.incident_id : rec.claim_id
  const fields = FIELDS[kind].filter(([k]) => k in rec)
  const [f, setF] = useState(Object.fromEntries(fields.map(([k]) => [k, rec[k] ?? ''])))
  const [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const save = async e => {
    e.preventDefault(); setBusy(true); setErr('')
    const x = { ...f, edited_by: user?.full_name || 'Admin', edited_at: new Date().toISOString() }
    if ('claim_amount' in x) x.claim_amount = Number(x.claim_amount) || 0
    try { const r = await (kind === 'incident' ? api.updateIncident(id, x) : api.updateClaim(id, x)); Object.assign(rec, x, Array.isArray(r) ? r[0] : r); onSaved?.(); onClose() }
    catch (e2) { setErr(errText ? errText(e2, t) : String(e2.message)) } finally { setBusy(false) }
  }
  return (
    <Modal title={`Edit ${id}`} onClose={onClose}>
      <form className="form-grid" onSubmit={save}>
        {fields.map(([k, label, big]) => <Field key={k} label={label} wide={!!big}>{big ? <textarea rows="3" value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} />  : CHOICES[k] ? <select value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })}>{!CHOICES[k].includes(f[k]) && <option value={f[k]}>{f[k] || '—'}</option>}{CHOICES[k].map(c => <option key={c}>{c}</option>)}</select>
          : <input {...(TYPE[k] || {})} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} />}</Field>)}
        {err && <p className="error wide">{err}</p>}
        <div className="wide"><button className="btn btn-primary" disabled={busy}>{busy ? '…' : 'Save changes'}</button></div>
      </form>
    </Modal>
  )
}
