import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { loadTasks, isDone, isOverdue } from '../lib/tasks'
import { initials, riskOf } from '../lib/risk'
import { readLog } from '../lib/localLog'
import { STAFF } from '../lib/config'
import { staffName } from '../lib/tasks'
import { ErrorBox, Field, Loading, Modal, PageHead, Pill, Required, Toast, errText, today } from '../components/ui'

const empty = { assigned_caregiver: '', full_name: '', age: '', gender: 'Female', emergency_contact: '', admission_date: today(), medical_conditions: '', known_allergies: '', medication_details: '', care_requirements: '', additional_notes: '' }
const RISK = { high: ['bad', 'riskHigh'], med: ['warn', 'riskMed'], low: ['ok', 'riskLow'] }

export default function Residents() {
  const { t } = useLang()
  const { user, isAdmin } = useAuth()
  const list = useLoad(() => api.residents(), [])
  const tasks = useLoad(() => loadTasks(user, isAdmin), [user?.worker_id, isAdmin])
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const [chip, setChip] = useState('all')
  const [sort, setSort] = useState('risk')
  const [adding, setAdding] = useState(false)
  const [toast, setToast] = useState('')

  const allTasks = tasks.data || []
  const openOf = r => allTasks.filter(x => x.resident_id === r.resident_id && !isDone(x)).length
  const hasAllergy = r => r.known_allergies && !/^(none|nil|no|-)$/i.test(r.known_allergies.trim())
  const RANK = { high: 0, med: 1, low: 2 }
  const rows = (list.data || [])
    .filter(r => `${r.full_name} ${r.resident_id}`.toLowerCase().includes(q.toLowerCase()))
    .filter(r => chip === 'all' || (chip === 'high' && riskOf(r, allTasks) === 'high') || (chip === 'allergy' && hasAllergy(r)) || (chip === 'open' && openOf(r) > 0))
    .sort((a, b) => sort === 'name' ? a.full_name.localeCompare(b.full_name) : sort === 'new' ? String(b.admission_date).localeCompare(String(a.admission_date)) : RANK[riskOf(a, allTasks)] - RANK[riskOf(b, allTasks)])

  return (
    <div className="stack">
      <PageHead title={t('residents')}>
        <input className="search" placeholder={t('search')} value={q} onChange={e => setQ(e.target.value)} />
        {isAdmin && <button className="btn btn-primary" onClick={() => setAdding(true)}>+ {t('addResident')}</button>}
      </PageHead>
      {!isAdmin && <p className="muted small">🔒 {t('myResidentsNote')}</p>}
      <div className="risk-guide">
        <span className="muted small">{t('riskGuide')}:</span>
        {Object.entries(RISK).map(([k, [kind, l]]) => <Pill key={k} kind={kind}>{t(l)}</Pill>)}
      </div>
      <div className="res-filters">
        <div className="seg">{['all', 'high', 'allergy', 'open'].map(k => <button key={k} className={chip === k ? 'on' : ''} onClick={() => setChip(k)}>{t('rf_' + k)}</button>)}</div>
        <label className="sort-by">{t('sortBy')} <select value={sort} onChange={e => setSort(e.target.value)}><option value="risk">{t('sortRisk')}</option><option value="name">{t('sortName')}</option><option value="new">{t('sortNew')}</option></select></label>
      </div>
      <Toast msg={toast} />
      {list.loading ? <Loading /> : list.error ? <ErrorBox error={list.error} onRetry={list.reload} /> : rows.length === 0 ? <p className="empty panel">{t('noResidents')}</p> : (
        <div className="res-grid">
          {rows.map((r, i) => {
            const risk = riskOf(r, allTasks)
            const [kind, label] = RISK[risk]
            const open = allTasks.filter(x => x.resident_id === r.resident_id && !isDone(x)).length
            return (
              <button key={r.resident_id} className={`res-card rise risk-${risk}`} style={{ '--i': Math.min(i, 10) }} onClick={() => nav(`/app/residents/${r.resident_id}`)}>
                <span className="avatar big">{initials(r.full_name)}</span>
                <div className="res-body">
                  <div className="res-top"><b>{r.full_name}</b><Pill kind={kind}>{t(label)}</Pill></div>
                  <small>{r.age} {t('years')} · {r.gender} · {r.resident_id}{isAdmin && r.assigned_caregiver ? ` · 👤 ${staffName(r.assigned_caregiver)}` : ''}</small>
                  {r.medical_conditions && <p>{r.medical_conditions}</p>}
                  <div className="res-tags">
                    {r.known_allergies && !/^(none|nil|no)$/i.test(r.known_allergies.trim()) && <span className="pill pill-bad">⚠ {r.known_allergies}</span>}
                    {open > 0 && <span className="pill pill-info">{open} {t('openTasksTile').toLowerCase()}</span>}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}
      {adding && <AddResident onClose={() => setAdding(false)} onDone={() => { setAdding(false); setToast(t('residentAdded')); setTimeout(() => setToast(''), 3000); list.reload() }} />}
    </div>
  )
}

export function Timeline({ r, tasks, incs, clms }) {
  const { t, lang } = useLang()
  const items = []
  if (r.admission_date) items.push({ date: r.admission_date, kind: 'admit', title: t('admitted'), icon: '⌂' })
  tasks.filter(x => x.resident_id === r.resident_id).forEach(x => {
    const d = isDone(x)
    items.push({ date: `${x.due_date}T${x.due_time || '00:00'}`, kind: d ? 'done' : isOverdue(x) ? 'late' : 'task', icon: d ? '✓' : '○',
      title: `${d ? t('taskDone') : t('taskDue')}: ${x.task_title || x.task_id}`, sub: `${x.task_id}${isOverdue(x) ? ` · ${t('overdue')}` : ''}` })
  })
  ;(incs || []).filter(x => x.resident_id === r.resident_id).forEach(x => {
    items.push({ date: `${x.incident_date}T${x.incident_time || '00:00'}`, kind: 'incident', icon: '△', title: `${t('incidentLogged')}: ${x.category}`, sub: [x.incident_id, x.location].filter(Boolean).join(' · ') })
  })
  ;(clms || []).filter(x => x.resident_id === r.resident_id).forEach(x => {
    items.push({ date: x.claim_date, kind: 'claim', icon: '₹', title: `${t('claimLogged')}: ${x.claim_category} ₹${x.claim_amount}`, sub: x.claim_id })
  })
  if (!incs || !clms) readLog().filter(e => e.resident_id === r.resident_id).forEach(e => {
    items.push({ date: e.date || e.at, kind: e.type, icon: e.type === 'incident' ? '△' : '₹',
      title: `${e.type === 'incident' ? t('incidentLogged') : t('claimLogged')}: ${e.title}`, sub: t('fromThisDevice') })
  })
  items.sort((a, b) => String(b.date).localeCompare(String(a.date)))
  const fmt = d => { const x = new Date(d); return Number.isNaN(x.getTime()) ? d : x.toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) }
  if (!items.length) return <p className="empty">{t('timelineEmpty')}</p>
  return (
    <>
      <ol className="timeline">
        {items.map((x, i) => (
          <li key={i} className={`tl tl-${x.kind} rise`} style={{ '--i': Math.min(i, 8) }}>
            <span className="tl-dot">{x.icon}</span>
            <div><small>{fmt(x.date)}</small><b>{x.title}</b>{x.sub && <small>{x.sub}</small>}</div>
          </li>
        ))}
      </ol>
      {(!incs || !clms) && <p className="muted small">{t('timelineNote')}</p>}
    </>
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
    const data = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]))
    try { await api.addResident(data); onDone() } catch (ex) { setErr(errText(ex, t)) } finally { setBusy(false) }
  }
  return (
    <Modal title={t('addResident')} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Required />
        <Field label={t('fullName')} wide req><input required minLength="2" value={f.full_name} onChange={set('full_name')} /></Field>
        <Field label={t('age')} req><input type="number" min="40" max="120" required value={f.age} onChange={set('age')} /></Field>
        <Field label={t('gender')} req><select required value={f.gender} onChange={set('gender')}><option value="Female">{t('female')}</option><option value="Male">{t('male')}</option><option value="Other">{t('other')}</option></select></Field>
        <Field label={t('assignedCaregiver')} req hint={t('assignedHint')}><select required value={f.assigned_caregiver} onChange={set('assigned_caregiver')}><option value="">—</option>{STAFF.map(s => <option key={s.id} value={s.id}>{s.name} ({s.id})</option>)}</select></Field>
        <Field label={t('emergencyContact')} req hint={t('phoneHint')}><input type="tel" inputMode="numeric" required pattern="[+]?[0-9 ]{10,15}" title={t('phoneHint')} value={f.emergency_contact} onChange={set('emergency_contact')} /></Field>
        <Field label={t('admissionDate')} req><input type="date" required max={today()} value={f.admission_date} onChange={set('admission_date')} /></Field>
        <Field label={t('medicalConditions')} wide req hint={t('noneIfNone')}><textarea rows="2" required value={f.medical_conditions} onChange={set('medical_conditions')} /></Field>
        <Field label={t('allergies')} req hint={t('noneIfNone')}><input required value={f.known_allergies} onChange={set('known_allergies')} /></Field>
        <Field label={t('medication')} req hint={t('noneIfNone')}><input required value={f.medication_details} onChange={set('medication_details')} /></Field>
        <Field label={t('careNeeds')} wide req><textarea rows="2" required value={f.care_requirements} onChange={set('care_requirements')} /></Field>
        <Field label={t('notes')} wide hint={t('optional')}><textarea rows="2" value={f.additional_notes} onChange={set('additional_notes')} /></Field>
        {err && <div className="alert alert-bad wide">{err}</div>}
        <div className="form-actions wide"><button type="button" className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button><button className="btn btn-primary" disabled={busy}>{busy ? t('saving') : t('save')}</button></div>
      </form>
    </Modal>
  )
}
