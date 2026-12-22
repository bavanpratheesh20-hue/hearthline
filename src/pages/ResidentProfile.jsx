import { printToken } from '../lib/printDoc'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang, LANGS } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { loadTasks, isCancelled, isDone, isOpen, isOverdue, localDay, staffName } from '../lib/tasks'
import { initials, riskOf } from '../lib/risk'
import { ConfirmDelete, ErrorBox, Field, Loading, Modal, Pill, errText, fmtDate } from '../components/ui'
import { STAFF } from '../lib/config'
import { RELATIONS, Timeline, relLabel } from './Residents'
import { incidentPatterns, patternText } from '../lib/pattern'

const RISK = { high: ['bad', 'riskHigh'], med: ['warn', 'riskMed'], low: ['ok', 'riskLow'] }
const none = v => !v || /^(none|nil|no|-)$/i.test(String(v).trim())
const ageDays = d => (Date.now() - new Date(d).getTime()) / 864e5
const phoneDigits = p => { const d = String(p || '').replace(/\D/g, ''); return d.length === 10 ? '91' + d : d }

export default function ResidentProfile() {
  const { id } = useParams()
  const nav = useNavigate()
  const { t, lang } = useLang()
  const { user, isAdmin } = useAuth()
  const list = useLoad(() => api.residents(), [])
  const tasks = useLoad(() => loadTasks(user, isAdmin), [user?.worker_id, isAdmin])
  const incs = useLoad(() => api.incidents().catch(() => null), [])
  const clms = useLoad(() => api.claims().catch(() => null), [])
  const [tab, setTab] = useState('overview')
  const [showSum, setShowSum] = useState(false)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (list.loading) return <Loading />
  if (list.error) return <ErrorBox error={list.error} onRetry={list.reload} />
  const r = (list.data || []).find(x => x.resident_id === id)
  if (!r) return <div className="stack"><Link to="/app/residents">← {t('residents')}</Link><p className="empty panel">{isAdmin ? t('noResidents') : `${t('notYourResident')}`}</p></div>

  const all = tasks.data || []
  const mine = all.filter(x => x.resident_id === id)
  const myInc = (incs.data || []).filter(x => x.resident_id === id)
  const myClm = (clms.data || []).filter(x => x.resident_id === id)
  const risk = riskOf(r, all)
  const [kind, label] = RISK[risk]
  const open = mine.filter(isOpen)
  const days = r.admission_date ? Math.max(0, Math.floor(ageDays(r.admission_date))) : '—'

  // Weekly summary built from this resident's own records (no AI call, no credits).
  const weekAgo = localDay(new Date(Date.now() - 6 * 864e5))
  const wkTasks = mine.filter(x => !isCancelled(x) && x.due_date >= weekAgo && x.due_date <= localDay(new Date()))
  const wkDone = wkTasks.filter(isDone).length
  const wkInc = myInc.filter(x => ageDays(x.created_at || x.incident_date) <= 7)
  const wkClm = myClm.filter(x => ageDays(x.created_at || x.claim_date) <= 7)
  const first = r.full_name.split(' ')[0]
  const summary = [
    `${first} ${t('wsTasks')} ${wkDone}/${wkTasks.length || 0}.`,
    wkInc.length ? `${wkInc.length} ${t('wsInc')}: ${wkInc.map(x => x.category).join(', ')}.` : t('wsNoInc'),
    open.filter(isOverdue).length ? `${open.filter(isOverdue).length} ${t('wsLate')}.` : t('wsNoLate'),
    wkClm.length ? `${wkClm.length} ${t('wsClm')} (₹${wkClm.reduce((s, x) => s + Number(x.claim_amount || 0), 0)}).` : '',
    risk === 'high' ? t('wsHigh') : risk === 'med' ? t('wsMed') : t('wsLow'),
  ].filter(Boolean)

  const phone = phoneDigits(r.emergency_contact)
  const pat = incidentPatterns(myInc)[0]
  // Family "today's update" from today's records (0 credits). One button per language.
  const todayIso = new Date().toLocaleDateString('en-CA')
  const isToday = d => localDay(d) === todayIso
  const tdy = mine.filter(x => x.due_date === todayIso && !isCancelled(x)), tdyDone = tdy.filter(isDone)
  const incToday = myInc.filter(x => isToday(x.incident_date || x.created_at))
  const dLabel = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
  const names = tdyDone.slice(0, 4).map(x => x.task_title).filter(Boolean).join(', ')
  const famMsg = l => (l === 'hi'
    ? `आज का अपडेट – ${r.full_name} (${dLabel}):\n• देखभाल काम: ${tdy.length} में से ${tdyDone.length} पूरे${names ? ` (${names})` : ''}।\n• ${incToday.length ? incToday.map(x => `घटना: ${x.category}${x.incident_time ? ` ${x.incident_time.slice(0, 5)} बजे` : ''}। उठाया गया कदम: ${x.immediate_actions || 'स्टाफ ने संभाला'}।`).join(' ') : 'आज कोई घटना नहीं, शांत दिन।'}\nकोई सवाल हो तो हमें कॉल करें। – Hearthline Care Home`
    : l === 'ta'
    ? `இன்றைய தகவல் – ${r.full_name} (${dLabel}):\n• பராமரிப்பு பணிகள்: ${tdyDone.length}/${tdy.length} முடிந்தன${names ? ` (${names})` : ''}.\n• ${incToday.length ? incToday.map(x => `சம்பவம்: ${x.category}${x.incident_time ? ` ${x.incident_time.slice(0, 5)}` : ''}. எடுத்த நடவடிக்கை: ${x.immediate_actions || 'ஊழியர்கள் கவனித்தனர்'}.`).join(' ') : 'இன்று எந்த சம்பவமும் இல்லை, அமைதியான நாள்.'}\nகேள்விகள் இருந்தால் எங்களை அழைக்கவும். – Hearthline Care Home`
    : `Today's update for ${r.full_name} (${dLabel}):\n• Care tasks: ${tdyDone.length} of ${tdy.length} done${names ? ` (${names})` : ''}.\n• ${incToday.length ? incToday.map(x => `Incident: ${x.category}${x.incident_time ? ` at ${x.incident_time.slice(0, 5)}` : ''}. Action taken: ${x.immediate_actions || 'handled by staff'}.`).join(' ') : 'No incidents today, a calm day.'}\nPlease call us if you have any questions. – Hearthline Care Home`)
  const kin = String(r.guardian_name || '').trim()
  const kinLine = [kin, relLabel(r.guardian_relation, t)].filter(Boolean).join(' · ')
  const greet = l => (kin ? (l === 'ta' ? `அன்புள்ள ${kin},\n` : `Dear ${kin},\n`) : '') + famMsg(l)
  const waMsg = l => encodeURIComponent(greet(l))
  // Opens a ready-written email: Gmail on a computer, the phone's own mail app on a phone. Staff read it and press Send.
  const email = String(r.family_email || '').trim()
  const onPhone = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)
  const mailHref = l => {
    const su = encodeURIComponent(l === 'ta' ? `இன்றைய தகவல்: ${r.full_name} (${dLabel})` : `Today's update: ${r.full_name} (${dLabel})`), body = encodeURIComponent(greet(l).replace(/\n/g, '\r\n'))
    return onPhone ? `mailto:${encodeURIComponent(email)}?subject=${su}&body=${body}` : `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${su}&body=${body}`
  }
  const tabs = [['overview', t('overview')], ['timeline', t('careTimeline')], ['tasks', `${t('tasks')} (${mine.length})`], ['incidents', `${t('incidents')} (${myInc.length})`], ['claims', `${t('claims')} (${myClm.length})`]]
  const go = (path) => nav(path, { state: { resident_id: id, open: true } })

  return (
    <div className="stack profile">
      <Link to="/app/residents" className="back-link">← {t('residents')}</Link>
      {pat && <div className="panel rise" style={{ borderLeft: '4px solid #d9534f', color: '#d9534f', fontWeight: 600 }}>{patternText(pat, lang)}</div>}
      <section className={`prof-hero risk-${risk} rise`}>
        <div className="prof-glow" />
        <span className="prof-avatar"><span>{initials(r.full_name)}</span></span>
        <div className="prof-id">
          <h1>{r.full_name}</h1>
          <p>{r.age} {t('years')} · {r.gender} · {r.resident_id}</p>
          {r.assigned_caregiver && <p>{t('assignedCaregiver')}: <b>{staffName(r.assigned_caregiver)}</b>{!isAdmin && <span className="pill pill-info" style={{ marginLeft: 8 }}>{t('viewOnly')}</span>}</p>}
          <div className="prof-tags"><Pill kind={kind}>{t(label)}</Pill>{!none(r.known_allergies) && <span className="pill pill-bad">⚠ {r.known_allergies}</span>}</div>
        </div>
        <div className="prof-stats">
          <div><b>{days}</b><small>{t('daysWithUs')}</small></div>
          <div><b>{open.length}</b><small>{t('openTasksTile')}</small></div>
          <div><b>{myInc.length}</b><small>{t('incidents')}</small></div>
        </div>
      </section>

      <div className="prof-actions">
        {isAdmin && <button className="qb" onClick={() => setEditing(true)}>{t('editResident')}</button>}
        {isAdmin && <button className="qb" onClick={() => go('/app/tasks')}>+ {t('addTask')}</button>}
        {isAdmin && <button className="qb qb-del" onClick={() => setDeleting(true)}>{t('deleteResident')}</button>}
        <button className="qb red" onClick={() => go('/app/incidents')}>△ {t('reportIncident')}</button>
        <button className="qb" onClick={() => go('/app/claims')}>₹ {t('fileClaim')}</button>
      </div>

      <div className="prof-grid">
        <div className="stack">
          <div className="tabs" role="tablist">
            {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
          </div>
          <section className="panel">
            {tab === 'overview' && <VisualOverview r={r} t={t} />}
            {tab === 'timeline' && <Timeline r={r} tasks={all} incs={incs.data} clms={clms.data} />}
            {tab === 'tasks' && <ul className="mini-list">{mine.length ? mine.map(x => <li key={x.task_id}><span className={`feed-ic tone-${isDone(x) ? 'ok' : isOverdue(x) ? 'bad' : 'info'}`}>{isDone(x) ? '✓' : '○'}</span><div><b>{x.task_title || x.task_id}</b><small>{x.due_date} {x.due_time?.slice(0, 5)} · {staffName(x.assigned_worker_id)} · {x.status}</small></div></li>) : <li className="empty">—</li>}</ul>}
            {tab === 'incidents' && <ul className="mini-list">{myInc.length ? myInc.map(x => <li key={x.incident_id}><span className="feed-ic tone-warn">△</span><div><b>{x.category}{x.location ? ` · ${x.location}` : ''}</b><small>{x.incident_id} · {x.incident_date}</small></div></li>) : <li className="empty">—</li>}</ul>}
            {tab === 'claims' && <ul className="mini-list">{myClm.length ? myClm.map(x => <li key={x.claim_id}><span className="feed-ic">₹</span><div><b>{x.claim_category} ₹{x.claim_amount}</b><small>{x.claim_id} · {x.claim_date}</small></div></li>) : <li className="empty">—</li>}</ul>}
          </section>
        </div>

        <aside className="stack">
          <section className="note-card">
            <div className="note-head"><div><b>{t('weeklySummary')}</b><small>{t('last7days')}</small></div></div>
            {showSum ? <ul className={`ho-list ${lang === 'en' ? '' : lang}`}>{summary.map((s, i) => <li key={i}>{s}</li>)}</ul>
              : <button className="btn btn-soft btn-sm" onClick={() => setShowSum(true)}>{t('makeSummary')}</button>}
          </section>

          <section className="panel emer-card">
            <h2>{t('emergencyInfo')}</h2>
            <dl>
              <dt>{t('allergies')}</dt><dd className={none(r.known_allergies) ? '' : 'hot'}>{r.known_allergies || '—'}</dd>
              <dt>{t('medicalConditions')}</dt><dd>{r.medical_conditions || '—'}</dd>
              <dt>{t('medication')}</dt><dd>{r.medication_details || '—'}</dd>
              <dt>{t('emergencyContact')}</dt><dd>{r.emergency_contact || '—'}</dd>
            </dl>
            <button className="btn btn-ghost btn-sm no-print" onClick={() => printToken({ ...r, emergency_contact: [kinLine, r.emergency_contact].filter(Boolean).join(' · ') }, { title: t('emergencyInfo'), name: t('fullName'), age: t('age'), allergies: t('allergies'), conditions: t('medicalConditions'), meds: t('medication'), contact: t('emergencyContact') })}>{t('printCard')}</button>
          </section>

          <section className="panel family">
            <h2>{t('family')}</h2>
            <p className="muted small">{kinLine && <><b>{kinLine}</b><br /></>}{r.emergency_contact || '—'}<br />{email || t('noFamilyEmail')}</p>
            <div className="fam-btns">
              <a className={`btn btn-primary ${phone ? '' : 'disabled'}`} href={phone ? `tel:+${phone}` : undefined}>{t('call')}</a>
              {LANGS.map(([l, , short]) => <a key={l} className={`btn wa ${phone ? '' : 'disabled'}`} href={phone ? `https://wa.me/${phone}?text=${waMsg(l)}` : undefined} target="_blank" rel="noreferrer">WhatsApp · {short}</a>)}
              {!email && isAdmin ? <button className="btn btn-soft" onClick={() => setEditing(true)}>+ {t('addFamilyEmail')}</button> : LANGS.map(([l, , short]) => <a key={`m${l}`} className={`btn btn-soft ${email ? '' : 'disabled'}`} href={email ? mailHref(l) : undefined} target={onPhone ? undefined : '_blank'} rel="noreferrer">{t('emailWord')} · {short}</a>)}
            </div>
          </section>
        </aside>
      </div>
      {editing && <EditResident r={r} onClose={() => setEditing(false)} onDone={() => { setEditing(false); list.reload() }} />}
      {deleting && <ConfirmDelete title={`${t('deleteResident')}: ${r.full_name}`} text={t('deleteResidentText').replace('{n}', open.length)} onClose={() => setDeleting(false)}
        onYes={async () => { await api.deleteResident(r.resident_id); nav('/app/residents', { replace: true }) }} />}
    </div>
  )
}

const OPTIONAL = ['additional_notes', 'family_email', 'guardian_name', 'guardian_relation']
const EDIT_FIELDS = [['medical_conditions', 'medicalConditions', 1], ['known_allergies', 'allergies'], ['medication_details', 'medication'], ['care_requirements', 'careNeeds', 1], ['guardian_name', 'guardianName'], ['guardian_relation', 'guardianRelation'], ['emergency_contact', 'emergencyContact'], ['family_email', 'familyEmail'], ['additional_notes', 'notes', 1]]

// Admin only: edit a resident's details (saved straight to Supabase, 0 SNS credits).
function EditResident({ r, onClose, onDone }) {
  const { t } = useLang()
  const [f, setF] = useState(() => Object.fromEntries([['full_name', r.full_name || ''], ['age', r.age == null ? '' : String(r.age)], ...EDIT_FIELDS.map(([k]) => [k, r[k] || '']), ['assigned_caregiver', r.assigned_caregiver || '']]))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const set = k => e => setF({ ...f, [k]: e.target.value })
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr('')
    const data = { resident_id: r.resident_id, ...Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim()])), age: Number(f.age) }
    try { await api.updateResident(data); onDone() } catch (ex) { setErr(errText(ex, t)) } finally { setBusy(false) }
  }
  return (
    <Modal title={`${t('editResident')}: ${r.full_name}`} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label={t('fullName')} req><input required minLength="2" value={f.full_name} onChange={set('full_name')} /></Field>
        <Field label={t('age')} req><input type="number" required min="40" max="120" value={f.age} onChange={set('age')} /></Field>
        {EDIT_FIELDS.map(([k, l, big]) => (
          <Field key={k} label={t(l)} wide={!!big} req={!OPTIONAL.includes(k)}>
            {big ? <textarea rows="2" required={k !== 'additional_notes'} value={f[k]} onChange={set(k)} />
              : k === 'guardian_relation' ? <select value={f[k]} onChange={set(k)}><option value="">—</option>{RELATIONS.map(v => <option key={v} value={v}>{relLabel(v, t)}</option>)}</select>
              : <input required={!OPTIONAL.includes(k)} value={f[k]} onChange={set(k)} {...(k === 'emergency_contact' ? { type: 'tel', pattern: '[+]?[0-9 ]{10,15}' } : k === 'family_email' ? { type: 'email' } : {})} />}
          </Field>
        ))}
        <Field label={t('assignedCaregiver')} req><select required value={f.assigned_caregiver} onChange={set('assigned_caregiver')}><option value="">—</option>{STAFF.map(s => <option key={s.id} value={s.id}>{s.name} ({s.id})</option>)}</select></Field>
        {err && <div className="alert alert-bad wide">{err}</div>}
        <div className="form-actions wide"><button type="button" className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button><button className="btn btn-primary" disabled={busy}>{busy ? t('saving') : t('save')}</button></div>
      </form>
    </Modal>
  )
}

// Visual overview: chips, a pill schedule and icon tiles instead of paragraphs (0 credits).
const split = v => String(v || '').split(/[,;\n]|\s+and\s+/i).map(x => x.trim()).filter(x => x && !none(x))
const P = {
  drop: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z', heart: 'M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21.5l8.8-8.8a5 5 0 0 0 0-7.1z',
  bone: 'M12 2v20M5 9l7-7 7 7', brain: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M9 10h.01M15 10h.01M9 15h6',
  lung: 'M3 12h4l3-8 4 16 3-8h4', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  steth: 'M6 3v6a4 4 0 0 0 8 0V3M10 13v3a4 4 0 0 0 8 0v-2M18 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4', walk: 'M13 4a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M10 22l2-7 3 3v4M9 12l2-5 4 2 2 4M12 15l-3-3',
  food: 'M7 2v20M4 2v6a3 3 0 0 0 6 0V2M17 2c-2 0-3 3-3 7h3v13', bed: 'M3 7v13M3 14h18v6M21 14v-3a3 3 0 0 0-3-3h-8v6M7 11a1.5 1.5 0 1 0 0-.1',
  bath: 'M4 12h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-3zM6 12V5a2 2 0 0 1 4 0', pill: 'M10.5 20.5a5 5 0 0 1-7-7l10-10a5 5 0 0 1 7 7zM8.5 8.5l7 7',
  run: 'M14 4a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M5 22l4-8 3 2 1 6M6 11l3-4h5l3 4 3 1', chat: 'M21 12a8 8 0 0 1-12 7l-5 1 1-4a8 8 0 1 1 16-4z',
  hand: 'M7 11V6a2 2 0 0 1 4 0v5M11 10V4a2 2 0 0 1 4 0v6M15 10V6a2 2 0 0 1 4 0v8a7 7 0 0 1-14 0v-3a2 2 0 0 1 2-2', alert: 'M12 3l10 18H2zM12 10v5M12 18v.01',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  sunrise: 'M17 18a5 5 0 0 0-10 0M12 2v7M4.2 10.2l1.4 1.4M1 18h2M21 18h2M18.4 11.6l1.4-1.4M23 22H1M8 6l4-4 4 4', moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z', note: 'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h6',
  cal: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
}
const Ic = ({ n, s = 16 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>
const COND_IC = [[/diab|sugar/i, 'drop'], [/bp|pressure|hypert|heart|cardi/i, 'heart'], [/arthr|joint|knee|hip|bone/i, 'bone'], [/dement|alzh|memory|park|stroke/i, 'brain'], [/asthma|copd|lung|breath/i, 'lung'], [/eye|vision|cataract/i, 'eye']]
const CARE_IC = [[/walk|mobil|fall|wheel/i, 'walk'], [/diet|food|meal|eat|salt/i, 'food'], [/bed|turn|sleep/i, 'bed'], [/bath|hygien|wash/i, 'bath'], [/medic|tablet|insulin/i, 'pill'], [/check|monitor|bp|sugar|vital/i, 'steth'], [/exerc|physio/i, 'run'], [/talk|social|company|mood/i, 'chat']]
const icon = (list, v, d) => (list.find(([re]) => re.test(v)) || [, d])[1]
const SLOTS = [['m', /morn|breakfast|\bam\b|bd|twice/i, 'sunrise', 'Morning'], ['a', /after|noon|lunch|bd/i, 'sun', 'Afternoon'], ['n', /night|bed|evening|dinner|\bpm\b|hs/i, 'moon', 'Night']]
function VisualOverview({ r, t }) {
  const [notes, setNotes] = useState(false)
  const conds = split(r.medical_conditions), meds = split(r.medication_details), care = split(r.care_requirements)
  const slotOf = m => { const hit = SLOTS.filter(([, re]) => re.test(m)).map(x => x[0]); return hit.length ? hit : ['m'] }
  return (
    <div className="vo">
      {!none(r.known_allergies) && <div className="vo-allergy"><Ic n="alert" s={18} /> <b>{t('allergies')}:</b> {r.known_allergies}</div>}
      <h4>{t('medicalConditions')}</h4>
      <div className="vo-chips">{conds.length ? conds.map((c, i) => <span key={i} className="vo-chip"><Ic n={icon(COND_IC, c, 'steth')} s={15} /> {c}</span>) : <span className="muted">—</span>}</div>
      <h4>{t('medication')}</h4>
      {meds.length ? <div className="vo-pills">{SLOTS.map(([k, , ic, name]) => <div key={k} className="vo-slot"><span className="vo-slot-h"><Ic n={ic} s={18} /> {t('slot_' + { m: 'morning', a: 'afternoon', n: 'evening' }[k]) || name}</span>{meds.filter(m => slotOf(m).includes(k)).map((m, i) => <span key={i} className="vo-pill"><Ic n="pill" s={13} /> {m}</span>)}</div>)}</div> : <p className="muted">—</p>}
      <h4>{t('careNeeds')}</h4>
      <div className="vo-tiles">{care.length ? care.map((c, i) => <div key={i} className="vo-tile"><span><Ic n={icon(CARE_IC, c, 'hand')} s={22} /></span><small>{c}</small></div>) : <span className="muted">—</span>}</div>
      <div className="vo-foot"><span className="muted small"><Ic n="cal" s={13} /> {t('admissionDate')}: {fmtDate(r.admission_date) || '—'}</span>
        {r.additional_notes && <button className="btn btn-ghost btn-sm" onClick={() => setNotes(v => !v)}><Ic n="note" s={14} /> {t('notes')} {notes ? '▴' : '▾'}</button>}</div>
      {notes && <p className="vo-notes">{r.additional_notes}</p>}
    </div>
  )
}
