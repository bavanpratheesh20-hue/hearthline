import { useState } from 'react'
import { api } from '../lib/api'
import { useLang } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { ErrorBox, Field, Loading, Modal, PageHead, Toast, errText, today } from '../components/ui'

const empty = { full_name: '', age: '', gender: 'Female', emergency_contact: '', admission_date: today(), medical_conditions: '', known_allergies: '', medication_details: '', care_requirements: '', additional_notes: '' }

export default function Residents() {
  const { t } = useLang()
  const list = useLoad(() => api.residents(), [])
  const [q, setQ] = useState('')
  const [view, setView] = useState(null)
  const [adding, setAdding] = useState(false)
  const [toast, setToast] = useState('')

  const rows = (list.data || []).filter(r => `${r.full_name} ${r.resident_id}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="stack">
      <PageHead title={t('residents')}>
        <input className="search" placeholder={t('search')} value={q} onChange={e => setQ(e.target.value)} />
        <button className="btn btn-primary" onClick={() => setAdding(true)}>+ {t('addResident')}</button>
      </PageHead>
      <Toast msg={toast} />
      {list.loading ? <Loading /> : list.error ? <ErrorBox error={list.error} onRetry={list.reload} /> : rows.length === 0 ? <p className="empty panel">{t('noResidents')}</p> : (
        <div className="res-grid">
          {rows.map(r => (
            <button key={r.resident_id} className="res-card" onClick={() => setView(r)}>
              <span className="avatar big">{(r.full_name || '?')[0]}</span>
              <div>
                <b>{r.full_name}</b>
                <small>{r.age} {t('years')} · {r.gender} · {r.resident_id}</small>
                {r.medical_conditions && <p>{r.medical_conditions}</p>}
                {r.known_allergies && r.known_allergies.toLowerCase() !== 'none' && <span className="pill pill-bad">⚠ {r.known_allergies}</span>}
              </div>
            </button>
          ))}
        </div>
      )}
      {view && <ResidentModal r={view} onClose={() => setView(null)} />}
      {adding && <AddResident onClose={() => setAdding(false)} onDone={() => { setAdding(false); setToast(t('residentAdded')); setTimeout(() => setToast(''), 3000); list.reload() }} />}
    </div>
  )
}

function ResidentModal({ r, onClose }) {
  const { t } = useLang()
  const rows = [
    ['residentId', r.resident_id], ['age', r.age], ['gender', r.gender], ['emergencyContact', r.emergency_contact],
    ['admissionDate', r.admission_date], ['medicalConditions', r.medical_conditions], ['allergies', r.known_allergies],
    ['medication', r.medication_details], ['careNeeds', r.care_requirements], ['notes', r.additional_notes],
  ]
  return (
    <Modal title={r.full_name} onClose={onClose}>
      <dl className="detail">{rows.map(([k, v]) => <div key={k}><dt>{t(k)}</dt><dd>{v || '—'}</dd></div>)}</dl>
    </Modal>
  )
}

function AddResident({ onClose, onDone }) {
  const { t } = useLang()
  const [f, setF] = useState(empty)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const set = k => e => setF({ ...f, [k]: e.target.value })
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr('')
    try { await api.addResident(f); onDone() } catch (ex) { setErr(errText(ex, t)) } finally { setBusy(false) }
  }
  return (
    <Modal title={t('addResident')} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label={t('fullName')} wide><input required value={f.full_name} onChange={set('full_name')} /></Field>
        <Field label={t('age')}><input type="number" min="40" max="120" required value={f.age} onChange={set('age')} /></Field>
        <Field label={t('gender')}><select value={f.gender} onChange={set('gender')}><option value="Female">{t('female')}</option><option value="Male">{t('male')}</option><option value="Other">{t('other')}</option></select></Field>
        <Field label={t('emergencyContact')}><input type="tel" required value={f.emergency_contact} onChange={set('emergency_contact')} /></Field>
        <Field label={t('admissionDate')}><input type="date" required value={f.admission_date} onChange={set('admission_date')} /></Field>
        <Field label={t('medicalConditions')} wide><textarea rows="2" value={f.medical_conditions} onChange={set('medical_conditions')} /></Field>
        <Field label={t('allergies')}><input value={f.known_allergies} onChange={set('known_allergies')} /></Field>
        <Field label={t('medication')}><input value={f.medication_details} onChange={set('medication_details')} /></Field>
        <Field label={t('careNeeds')} wide><textarea rows="2" value={f.care_requirements} onChange={set('care_requirements')} /></Field>
        <Field label={t('notes')} wide hint={t('optional')}><textarea rows="2" value={f.additional_notes} onChange={set('additional_notes')} /></Field>
        {err && <div className="alert alert-bad wide">{err}</div>}
        <div className="form-actions wide"><button type="button" className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button><button className="btn btn-primary" disabled={busy}>{busy ? t('saving') : t('save')}</button></div>
      </form>
    </Modal>
  )
}
