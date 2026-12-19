// ===== SAMPLE DATA MODE (remove before the presentation) =====
// A fake backend that lives in the browser. No network calls, no credits.
// To remove: delete this file and the lines marked "DEMO" in api.js, Login.jsx and Layout.jsx.
const KEY = 'hearthline.demo'
export const isDemo = () => localStorage.getItem(KEY) === '1'
export const setDemo = on => { if (on) localStorage.setItem(KEY, '1'); else { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '.db') } }
export const DEMO_USERS = {
  admin: { full_name: 'Admin User', role: 'Admin', worker_id: 'ADM-001', email: 'admin@sample' },
  caregiver: { full_name: 'Anita Sharma', role: 'Caregiver', worker_id: 'WRK-001', email: 'anita@sample' },
}

const iso = x => x.toISOString().slice(0, 10)
const day = n => { const x = new Date(); x.setDate(x.getDate() + n); return iso(x) }
const ago = h => new Date(Date.now() - h * 36e5).toISOString()
const mk = (id, title, res, who, due, time, status, priority = 'Medium') => ({ task_id: id, task_title: title, resident_id: res, assigned_worker_id: who, due_date: due, due_time: time, status, priority, description: '' })

// Which caregiver looks after which resident (sample data).
const CARER = { 'RES-101': 'WRK-001', 'RES-102': 'WRK-001', 'RES-103': 'WRK-001', 'RES-104': 'WRK-003', 'RES-105': 'WRK-004' }

function seed() {
  const staff = [['WRK-001', 'Anita Sharma', 'Nurse'], ['WRK-002', 'Rahul Verma', 'Nurse'], ['WRK-003', 'Meena Iyer', 'Caregiver'], ['WRK-004', 'Priya Nair', 'Caregiver'], ['WRK-005', 'Suresh Kumar', 'Caregiver'], ['WRK-006', 'Kavitha Raj', 'Nurse']]
    .map(([worker_id, full_name, role]) => ({ worker_id, full_name, role, is_available: true }))
  const R = (id, n, a, g, adm, cond, all, med, care, ph) => ({ assigned_caregiver: CARER[id], resident_id: id, full_name: n, age: a, gender: g, admission_date: adm, medical_conditions: cond, known_allergies: all, medication_details: med, care_requirements: care, emergency_contact: ph, additional_notes: '' })
  const residents = [
    R('RES-101', 'Lakshmi Raman', 88, 'Female', '2025-03-14', 'Diabetes, hypertension, history of falls', 'Penicillin', 'Metformin 500mg, Amlodipine 5mg', 'Walker support, fall watch at night', '9876543210'),
    R('RES-102', 'Rajan Pillai', 79, 'Male', '2025-08-02', 'Mild arthritis', 'None', 'Calcium, Vitamin D', 'Daily walk, physio twice a week', '9876500000'),
    R('RES-103', 'Meena Sundaram', 82, 'Female', '2024-11-20', 'Heart condition', 'None', 'Aspirin 75mg', 'BP check twice a day', '9123456780'),
    R('RES-104', 'Krishnan Iyer', 91, 'Male', '2024-06-05', 'Dementia (early stage), hearing loss', 'Sulfa drugs', 'Donepezil 5mg', 'Reminders for meals, hearing aid check', '9988776655'),
    R('RES-105', 'Saraswathi Menon', 76, 'Female', '2026-10-01', 'Type 2 diabetes', 'None', 'Insulin (morning)', 'Sugar check before breakfast', '9090909090'),
  ]
  const tasks = [
    mk('TSK-001', 'Care plan review', 'RES-101', 'WRK-001', day(-2), '10:00:00', 'Pending', 'High'),
    mk('TSK-002', 'Morning medication', 'RES-101', 'WRK-001', day(0), '08:00:00', 'Completed'),
    mk('TSK-003', 'Blood pressure check', 'RES-103', 'WRK-001', day(0), '18:00:00', 'In Progress'),
    mk('TSK-004', 'Evening walk', 'RES-102', 'WRK-001', day(0), '17:30:00', 'Pending', 'Low'),
    mk('TSK-005', 'Physio session', 'RES-102', 'WRK-002', day(1), '11:00:00', 'Pending'),
    mk('TSK-006', 'Dental visit', 'RES-103', 'WRK-002', day(-1), '09:00:00', 'Completed'),
    mk('TSK-007', 'Weekly weigh-in', 'RES-101', 'WRK-003', day(-3), '09:00:00', 'Completed'),
    mk('TSK-008', 'Hearing aid check', 'RES-104', 'WRK-003', day(0), '12:00:00', 'Pending'),
    mk('TSK-009', 'Insulin dose', 'RES-105', 'WRK-004', day(0), '07:30:00', 'Completed', 'High'),
    mk('TSK-010', 'Sugar check', 'RES-105', 'WRK-004', day(0), '19:00:00', 'Pending', 'High'),
    mk('TSK-011', 'Memory activity', 'RES-104', 'WRK-005', day(2), '15:00:00', 'Pending', 'Low'),
    mk('TSK-012', 'Evening medication', 'RES-104', 'WRK-003', day(-1), '20:00:00', 'Pending', 'High'),
    mk('TSK-013', 'Blood pressure check', 'RES-103', 'WRK-001', day(-1), '18:00:00', 'Pending', 'High'),
    mk('TSK-014', 'Insulin dose', 'RES-105', 'WRK-004', day(-1), '07:30:00', 'Pending', 'High'),
    mk('TSK-015', 'Sugar check', 'RES-105', 'WRK-005', day(-2), '19:00:00', 'Pending'),
    mk('TSK-016', 'Night safety round', 'RES-101', 'WRK-006', day(-1), '23:00:00', 'Pending'),
  ]
  // Past records with mixed statuses (marked SAMPLE so they can be cleared later).
  const H = (status, by, hAgo, reason) => ({ status, by, at: ago(hAgo), ...(reason ? { reason } : {}) })
  const I = (id, res, cat, loc, d, tm, sev, rep, repId, desc, act, st, hist, aiS, miss, iss, next, hAgo) => ({ incident_id: id, resident_id: res, category: cat, location: loc, incident_date: day(d), incident_time: tm, severity: sev, reported_by: rep, reporter_id: repId, description: desc, immediate_actions: act, witnesses: '', observed_impact: '', review_status: st, reviewed_by: hist.length ? hist[hist.length - 1].by : '', reviewed_at: hist.length ? hist[hist.length - 1].at : '', history: hist, ai_summary: aiS, missing_information: miss, potential_issues: iss, suggested_tasks: next, created_at: ago(hAgo), sample: true })
  const incidents = [
    I('INC-001', 'RES-101', 'Fall', 'Bathroom', 0, '06:40:00', 'Medium', 'Anita Sharma', 'WRK-001', 'Slipped near the sink while washing, no injury seen.', 'Helped up, checked for pain, informed nurse.', 'Open', [], 'Fall in the bathroom with no visible injury. Resident has a history of falls.', 'Whether a doctor was informed, Floor was wet or dry', 'Risk of another fall at night', 'Non-slip mat in bathroom, Extra checks tonight', 3),
    I('INC-002', 'RES-104', 'Behaviour', 'Corridor', -2, '21:10:00', 'High', 'Meena Iyer', 'WRK-003', 'Confused at night and walked towards the gate. Brought back calmly.', 'Stayed with resident, called family.', 'Reviewed', [H('Reviewed', 'Admin User', 40)], 'Night-time confusion linked to early dementia. Wandering risk.', 'Time last seen in room', 'Wandering at night', 'Door alarm on, Check every 2 hours at night', 50),
    I('INC-003', 'RES-103', 'Illness', 'Room 3', -4, '14:20:00', 'High', 'Anita Sharma', 'WRK-001', 'Felt dizzy after lunch, BP was 160/100.', 'Made her lie down, rechecked BP after 30 min, called doctor.', 'Closed', [H('Reviewed', 'Admin User', 90), H('Closed', 'Admin User', 70)], 'High BP episode, settled after rest. Doctor reviewed.', 'None', 'Heart condition may worsen', 'BP check twice a day, Low-salt meals', 98),
    I('INC-004', 'RES-105', 'Medication', 'Room 5', -1, '08:15:00', 'Critical', 'Priya Nair', 'WRK-004', 'Morning insulin dose given 45 minutes late. Sugar was 240.', 'Gave insulin, rechecked sugar after 1 hour, told nurse.', 'Open', [], 'Late insulin led to high sugar. Needs a clear reminder process.', 'Who was on duty at 7:30', 'Repeat of late dose', 'Alarm reminder for 7:30 insulin, Check sugar again at noon', 26),
    I('INC-005', 'RES-102', 'Injury', 'Garden', -6, '17:45:00', 'Low', 'Anita Sharma', 'WRK-001', 'Small scrape on the left hand during the evening walk.', 'Cleaned and dressed the wound.', 'Closed', [H('Closed', 'Admin User', 130)], 'Minor scrape, cleaned and dressed.', 'None', 'None found', 'Check dressing tomorrow', 145),
    I('INC-006', 'RES-101', 'Fall', 'Bedroom', -9, '02:30:00', 'High', 'Kavitha Raj', 'WRK-006', 'Found sitting on the floor beside the bed at night. Bruise on right knee.', 'Checked for injury, applied ice, informed doctor in the morning.', 'Reviewed', [H('Reviewed', 'Admin User', 200)], 'Night fall with a bruise. Second fall this month.', 'Was the bed rail up', 'Repeated falls', 'Bed rail at night, Physio review', 215),
  ]
  const C = (id, res, cat, amt, d, by, byId, desc, st, hist, aiS, iss, hAgo) => ({ claim_id: id, resident_id: res, claim_category: cat, claim_amount: amt, claim_date: day(d), submitted_by: by, filed_by: byId, description: desc, review_status: st, reviewed_by: hist.length ? hist[hist.length - 1].by : '', reviewed_at: hist.length ? hist[hist.length - 1].at : '', reject_reason: hist.find(x => x.reason)?.reason || '', history: hist, ai_summary: aiS, potential_issues: iss, created_at: ago(hAgo), sample: true })
  const claims = [
    C('CLM-001', 'RES-102', 'Medicine', 1250, -1, 'Anita Sharma', 'WRK-001', 'Calcium and Vitamin D tablets for one month.', 'Pending', [], '₹1,250 for monthly supplements. Matches the medicine list.', 'None found', 26),
    C('CLM-002', 'RES-105', 'Doctor visit', 800, 0, 'Priya Nair', 'WRK-004', 'Diabetes review with Dr. Kumar.', 'Pending', [], '₹800 for a doctor visit. Normal amount.', 'Doctor name on receipt not given', 2),
    C('CLM-003', 'RES-101', 'Equipment', 3400, -5, 'Anita Sharma', 'WRK-001', 'New walker with seat after the recent fall.', 'Approved', [H('Approved', 'Admin User', 100)], '₹3,400 walker. Linked to the fall on record.', 'None found', 120),
    C('CLM-004', 'RES-104', 'Transport', 600, -3, 'Meena Iyer', 'WRK-003', 'Auto fare to the hearing clinic and back.', 'Rejected', [H('Rejected', 'Admin User', 60, 'No receipt attached')], '₹600 transport. No receipt mentioned.', 'Receipt missing', 75),
    C('CLM-005', 'RES-103', 'Hospital', 5200, -8, 'Anita Sharma', 'WRK-001', 'ECG and blood tests at City Hospital.', 'Approved', [H('Approved', 'Admin User', 180)], '₹5,200 for tests after high BP episode.', 'None found', 190),
    C('CLM-006', 'RES-101', 'Medicine', 2900, -2, 'Anita Sharma', 'WRK-001', 'Diabetes and BP tablets for two months.', 'Rejected', [H('Rejected', 'Admin User', 30, 'Duplicate claim')], '₹2,900 medicine. Similar to an earlier claim.', 'Possible duplicate', 48),
    C('CLM-007', 'RES-104', 'Medicine', 950, -1, 'Meena Iyer', 'WRK-003', 'Donepezil tablets, one strip.', 'Pending', [], '₹950 for prescribed dementia medicine.', 'None found', 20),
  ]
  const shifts = []
  for (let i = -3; i < 10; i++) [['Morning', 'WRK-001'], ['Morning', 'WRK-004'], ['Evening', 'WRK-002'], ['Evening', 'WRK-005'], ['Night', 'WRK-003'], ['Night', 'WRK-006']]
    .forEach(([shift, worker_id], j) => { if (j < 5 || i % 2) shifts.push({ shift_id: `SH-${i}${j}`, work_date: day(i), shift, worker_id, ward: `Ward ${1 + (j % 2)}` }) })
  return { v: 2, staff, residents, tasks, incidents, claims, shifts, alerts: [], n: 100 }
}

let db = null
const load = () => { if (!db) { try { db = JSON.parse(localStorage.getItem(KEY + '.db')) } catch { db = null } if (!db || db.v !== 2) { db = seed(); localStorage.removeItem('hearthline.reviews') } db.residents.forEach(r => { if (!r.assigned_caregiver) r.assigned_caregiver = CARER[r.resident_id] || 'WRK-001' }) } return db }
const save = () => localStorage.setItem(KEY + '.db', JSON.stringify(db))
const nid = p => `${p}-${String(++load().n).padStart(3, '0')}`
const ai = obj => ({ content: { parts: [{ text: JSON.stringify(obj) }] } })
const isDone = t => /complete|done/i.test(t.status || '')

export async function demoPost(body) {
  await new Promise(r => setTimeout(r, 250))
  const d = load(), x = body.data || {}, a = body.action
  let out = null
  if (body.email !== undefined) out = [body.email.startsWith('anita') ? DEMO_USERS.caregiver : DEMO_USERS.admin]
  else if (a === 'resident_list') out = x.resident_id ? d.residents.filter(r => r.resident_id === x.resident_id) : d.residents
  else if (a === 'resident') { const r = { ...x, resident_id: nid('RES') }; d.residents.push(r); out = r }
  else if (a === 'task' && body.operation === 'list') out = d.tasks.filter(t => t.assigned_worker_id === x.assigned_worker_id)
  else if (a === 'task' && body.operation === 'create') { const t = { status: 'Pending', ...x, task_id: nid('TSK') }; d.tasks.push(t); out = t }
  else if (a === 'task' && body.operation === 'update') { d.tasks = d.tasks.map(t => t.task_id === x.task_id ? { ...t, status: x.status, completed_at: /complete/i.test(x.status) ? new Date().toISOString() : t.completed_at } : t); out = {} }
  else if (a === 'task' && body.operation === 'reassign') { d.tasks = d.tasks.map(t => t.task_id === x.task_id ? { ...t, assigned_worker_id: x.new_worker_id } : t); out = {} }
  else if (a === 'compliance') out = d.tasks.filter(t => !isDone(t) && t.due_date < day(0)).map(t => ({ ...t, status: 'Overdue' }))
  else if (a === 'incident') {
    const r = body.language === 'ta'
      ? { ai_summary: 'மாதிரி AI சுருக்கம்: சம்பவம் பதிவு செய்யப்பட்டது.', missing_information: 'மருத்துவரிடம் தெரிவிக்கப்பட்டதா', potential_issues: 'மீண்டும் விழும் அபாயம்', suggested_tasks: '24 மணி நேரத்தில் மருத்துவர் பரிசோதனை', review_recommendation: 'மறுஆய்வுக்குத் தயார்' }
      : { ai_summary: `Sample AI review: ${x.category || 'Incident'} recorded${x.location ? ` in ${x.location}` : ''}. Staff responded and the resident is stable.`, missing_information: 'Whether a doctor was informed, Exact time found', potential_issues: 'Risk of it happening again', suggested_tasks: 'Doctor review within 24 hours, Extra checks tonight', review_recommendation: 'Ready for review' }
    d.incidents.unshift({ ...x, ...r, review_status: 'Open', history: [], incident_id: nid('INC'), created_at: new Date().toISOString() })
    out = ai(r)
  } else if (a === 'reimbursement') {
    const r = { ai_summary: `Sample AI review: ₹${x.claim_amount || 0} for ${x.claim_category || 'expense'}. Looks reasonable.`, missing_information: 'Pharmacy or doctor name', potential_issues: 'None found', review_recommendation: 'Approve after receipt check' }
    d.claims.unshift({ ...x, ...r, review_status: 'Pending', history: [], claim_id: nid('CLM'), created_at: new Date().toISOString() })
    out = ai(r)
  } else if (a === 'report') {
    const open = d.tasks.filter(t => !isDone(t)).length
    out = { total_residents: d.residents.length, total_incidents: d.incidents.length, total_reimbursements: d.claims.length, pending_tasks: open, overdue_tasks: d.tasks.filter(t => !isDone(t) && t.due_date < day(0)).length, compliance_issues: 1,
      ai_summary: body.language === 'ta' ? `மாதிரி தரவு: ${d.residents.length} குடியிருப்பாளர்கள், ${open} திறந்த பணிகள். லக்ஷ்மி ராமனின் பராமரிப்புத் திட்ட மறுஆய்வு தாமதம்.` : `Sample data: ${d.residents.length} residents in care with ${open} open tasks. Lakshmi Raman's care plan review is overdue and should be done first. One fall was reported this morning; she is fine.` }
  } else if (a === 'staff_list') out = d.staff
  else if (a === 'task_list') out = d.tasks
  else if (a === 'incident_list') out = d.incidents
  else if (a === 'claim_list') out = d.claims
  else if (a === 'incident_review' || a === 'claim_review') { const [k, col] = a === 'incident_review' ? ['incidents', 'incident_id'] : ['claims', 'claim_id']; d[k] = d[k].map(r => r[col] === x.id ? { ...r, review_status: x.status, reviewed_by: x.by, reviewed_at: x.at, reject_reason: x.reason || '', history: [...(r.history || []), { status: x.status, by: x.by, at: x.at, ...(x.reason ? { reason: x.reason } : {}) }] } : r); out = d[k].find(r => r[col] === x.id) }
  else if (a === 'resident_update') { d.residents = d.residents.map(r => r.resident_id === x.resident_id ? { ...r, ...x } : r); out = d.residents.find(r => r.resident_id === x.resident_id) }
  else if (a === 'list' && 'from' in x) out = d.shifts.filter(s => s.work_date >= x.from && s.work_date <= x.to && (!x.worker_id || s.worker_id === x.worker_id))
  else if (a === 'assign') { d.shifts = d.shifts.filter(s => !(s.work_date === x.work_date && s.shift === x.shift && s.worker_id === x.worker_id)); out = { ...x, shift_id: nid('SH') }; d.shifts.push(out) }
  else if (a === 'remove') { d.shifts = d.shifts.filter(s => s.shift_id !== x.shift_id); out = {} }
  else if (a === 'list') out = d.alerts
  else if (a === 'create') { out = { kind: 'sos', status: 'open', replies: [], to_ids: 'admin', ...x, alert_id: nid('ALT'), created_at: new Date().toISOString() }; d.alerts.unshift(out) }
  else if (a === 'reply') { d.alerts = d.alerts.map(al => al.alert_id === x.alert_id ? { ...al, replies: [...al.replies, { by: x.by, by_id: x.by_id, text: x.text, at: new Date().toISOString() }], status: al.status === 'open' ? 'handling' : al.status, responded_at: al.responded_at || new Date().toISOString() } : al); out = d.alerts.find(al => al.alert_id === x.alert_id) }
  else if (a === 'status') { d.alerts = d.alerts.map(al => al.alert_id === x.alert_id ? { ...al, status: x.status, responded_at: al.responded_at || new Date().toISOString() } : al); out = d.alerts.find(al => al.alert_id === x.alert_id) }
  save()
  return out
}
