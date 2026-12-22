import { MAIN_URL, DATA_URL, LISTS_URL, SOS_URL, SHIFTS_URL, SAVER_MODE, CACHE_MS } from './config'

import { signInEmail, admin, saveAiReview } from './supa'

async function post(url, body) {
  let res
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('network')
  }
  const text = await res.text()
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  if (!text) return null
  try { return JSON.parse(text) } catch { return text }
}

// Gemini replies come back as text that holds JSON, sometimes in ``` fences.
export function parseAiText(text) {
  if (typeof text !== 'string') return text
  const clean = text.replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '').trim()
  try { return JSON.parse(clean) } catch { return clean }
}

// Turn any backend reply into plain data.
export function unwrap(json) {
  if (json == null) return null
  if (Array.isArray(json)) {
    if (json.length === 1) return unwrap(json[0])
    return json.map(unwrap)
  }
  if (typeof json !== 'object') return parseAiText(json)
  if (json.content?.parts) return parseAiText(json.content.parts.map(p => p.text || '').join(''))
  if (json.candidates?.[0]?.content?.parts) return unwrap(json.candidates[0])
  if ('body' in json && ('statusCode' in json || Object.keys(json).length <= 2)) return json.body
  if (json.data !== undefined && Object.keys(json).length === 1) return unwrap(json.data)
  if (typeof json.content === 'string') return parseAiText(json.content)
  if (typeof json.text === 'string') return parseAiText(json.text)
  return json
}

// Reads are safe to repeat, so try once more if the backend times out.
// In credit-saver mode, reads are reused for CACHE_MS and not retried.
const cache = new Map()
export function clearCache() { cache.clear() }
async function read(url, body) {
  const key = url + JSON.stringify(body)
  const hit = cache.get(key)
  if (CACHE_MS && hit && Date.now() - hit.at < CACHE_MS) return hit.val
  const val = SAVER_MODE ? await post(url, body) : await post(url, body).catch(() => post(url, body))
  if (CACHE_MS) cache.set(key, { at: Date.now(), val })
  return val
}

function onlyMine(rows, tasks = []) {
  let u = null
  try { u = JSON.parse(localStorage.getItem('hearthline.user')) } catch { /* signed out */ }
  if (!u || (u.role || '').toLowerCase() === 'admin') return rows
  // Also show residents this caregiver has tasks for, in case the resident has no caregiver set.
  const mine = new Set(tasks.filter(x => x.assigned_worker_id === u.worker_id).map(x => x.resident_id))
  return rows.filter(r => r.assigned_caregiver === u.worker_id || mine.has(r.resident_id))
}

// ===== All reads come from ONE SNS call, kept in this browser until Refresh or sign-in. =====
const DKEY = 'hearthline.data'
let data = null
try { data = JSON.parse(localStorage.getItem(DKEY)) } catch { data = null }
let pending = null
const keep = () => { try { localStorage.setItem(DKEY, JSON.stringify(data)) } catch { /* storage full */ } window.dispatchEvent(new Event('hearthline:data')) }
const dayOf = v => new Date(v).toDateString()
let triedToday = false // one automatic reload per visit, so a failed one can't repeat
export const dataAt = () => data?.at || data?._at || null
export function clearData() { data = null; pending = null; localStorage.removeItem(DKEY); cache.clear() }
export async function appData(force) {
  // A copy kept from an earlier day is out of date, so load it again once.
  const old = data && !triedToday && dayOf(data.at || data._at) !== dayOf(Date.now())
  if (data && !force && !old) return data
  if (!pending) pending = post(DATA_URL, {}).then(j => {
    let d = unwrap(j)
    if (Array.isArray(d)) d = d[0]
    if (!d || typeof d !== 'object' || !('residents' in d)) throw new Error('bad data')
    if (!d.at) d._at = new Date().toISOString()
    data = d; cache.clear(); keep(); return d
  }).catch(e => { if (data && !force) return data; throw e }).finally(() => { triedToday = true }).finally(() => { pending = null })
  return pending
}
// After a save, change the kept copy so the screen updates without another call.
function patch(list, match, change) {
  cache.clear()
  if (!data?.[list]) return
  data[list] = data[list].map(x => (match(x) ? { ...x, ...change } : x)); keep()
}
function add(list, row) { cache.clear(); if (!data?.[list]) return; data[list] = [row, ...data[list]]; keep() }
function drop(list, match) { cache.clear(); if (!data?.[list]) return; data[list] = data[list].filter(x => !match(x)); keep() }
const row = (r, fallback) => { const v = Array.isArray(r) ? r[0] : r; return v && typeof v === 'object' && !('statusCode' in v) ? { ...fallback, ...v } : fallback }

// Find the record ID the backend sent back (e.g. INC-012), else a temporary one.
function realId(r, re, prefix) {
  const v = Array.isArray(r) ? r[0] : r
  if (v && typeof v === 'object') { const k = Object.keys(v).find(x => re.test(x.trim())); if (k && v[k]) return String(v[k]).trim() }
  return `${prefix}-${Date.now()}`
}
// Keep the AI review that came back with a new incident/claim, so its detail page can show it.
const AI_KEYS = ['ai_summary', 'review_summary', 'missing_information', 'potential_issues', 'suggested_tasks', 'review_recommendation']
function aiOf(r) {
  let v = Array.isArray(r) ? r[0] : r
  if (typeof v === 'string') { try { v = JSON.parse(v.replace(/^```(json)?|```$/g, '').trim()) } catch { return v.trim() ? { ai_summary: v.trim() } : {} } }
  if (!v || typeof v !== 'object') return {}
  const out = {}
  for (const k of Object.keys(v)) { const kk = k.trim(); if (AI_KEYS.includes(kk) && v[k]) out[kk] = Array.isArray(v[k]) ? v[k].join(', ') : String(v[k]) }
  if (!out.ai_summary && out.review_summary) out.ai_summary = out.review_summary
  return out
}
// SNS puts these values inside a JSON text, so a quote or a new line would break the save.
const safeText = x => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, typeof v === 'string' ? v.replace(/"/g, "'").replace(/[\\\s]+/g, ' ') : v]))
// SNS replies with the review only. Supabase saves it and tells us the record's real ID (e.g. INC-012),
// so closing or checking the new record straight away changes the right one.
async function keepReview(kind, id, ai) {
  // If the AI was busy, ai is empty: the record is saved without a review and we still get its real ID.
  return (await saveAiReview(kind, id, ai).catch(() => null)) || id
}
const withId = (ai, key, id) => (/-\d{10,}$/.test(id) ? ai : { [key]: id, ...ai })
const asList = v => (Array.isArray(v) ? v : v ? [v] : [])

export const api = {
  async shifts(from, to, worker_id) {
    const d = await appData()
    // The kept copy holds 1 week back to 3 weeks ahead; ask SNS only for other weeks.
    const lo = d.at ? new Date(new Date(d.at).getTime() - 7 * 864e5).toISOString().slice(0, 10) : ''
    const hi = d.at ? new Date(new Date(d.at).getTime() + 21 * 864e5).toISOString().slice(0, 10) : ''
    if (from >= lo && to <= hi) return (d.shifts || []).filter(s => s.work_date >= from && s.work_date <= to && (!worker_id || s.worker_id === worker_id))
    return asList(unwrap(await read(SHIFTS_URL, { action: 'list', data: { from, to, ...(worker_id ? { worker_id } : {}) } })))
  },
  async shiftAssign(x) { const r = unwrap(await post(SHIFTS_URL, { action: 'assign', data: x })); drop('shifts', s => s.work_date === x.work_date && s.shift === x.shift && s.worker_id === x.worker_id); add('shifts', row(r, x)); return r },
  async shiftRemove(shift_id) { const r = unwrap(await post(SHIFTS_URL, { action: 'remove', data: { shift_id } })); drop('shifts', s => s.shift_id === shift_id); return r },
  async alerts() { return asList(unwrap(await post(SOS_URL, { action: 'list' }))) },
  async alertCreate(data) { return unwrap(await post(SOS_URL, { action: 'create', data })) },
  async alertReply(alert_id, by, by_id, text) { return unwrap(await post(SOS_URL, { action: 'reply', data: { alert_id, by, by_id, text } })) },
  async alertStatus(alert_id, status, by) { return unwrap(await post(SOS_URL, { action: 'status', data: { alert_id, status, by } })) },
  async login(email, password) {
    return signInEmail(email, password)
  },
  // Caregivers only see the residents assigned to them (admins see everyone).
  async residents() { const d = await appData(); return onlyMine(d.residents || [], d.tasks || []) },
  async resident(resident_id) { const d = await appData(); return onlyMine(d.residents || [], d.tasks || []).find(r => r.resident_id === resident_id) || null },
  async addResident(x) {
    const r = unwrap(await post(MAIN_URL, { action: 'resident', data: x }))
    // Use the saved row, with its real ID. The workflow's reply may not include it, so read it back (0 credits).
    let real = row(r, null)
    if (!real?.resident_id) real = await admin.newestResident(x.full_name).catch(() => null)
    const saved = real ? { ...x, ...real } : { resident_id: `RES-${Date.now()}`, ...x }
    let partial = false
    // If the workflow did not store these, save them directly (0 credits).
    const miss = Object.fromEntries(['family_email', 'guardian_name', 'guardian_relation', 'assigned_caregiver'].filter(k => x[k] && real?.[k] !== x[k]).map(k => [k, x[k]]))
    if (Object.keys(miss).length) await admin.updateResident(saved.resident_id, miss).then(() => Object.assign(saved, miss)).catch(() => { partial = true })
    add('residents', saved)
    return { saved, partial }
  },
  async tasks(assigned_worker_id) { return ((await appData()).tasks || []).filter(x => x.assigned_worker_id === assigned_worker_id) },
  async addTask(x) {
    const r = unwrap(await post(MAIN_URL, { action: 'task', operation: 'create', data: x }))
    const id = realId(r, /^task_?id$/i, 'TSK')
    add('tasks', row(r, { task_id: id, status: 'Pending', ...x }))
    // No real ID came back: reload the data on the next screen, so Done/Reassign use the real ID.
    if (/^TSK-\d{10,}$/.test(id)) clearData()
    return r
  },
  async updateTask(task_id, status) {
    const r = unwrap(await post(MAIN_URL, { action: 'task', operation: 'update', data: { task_id, status } }))
    patch('tasks', x => x.task_id === task_id, { status, completed_at: (status || '').toLowerCase() === 'completed' ? new Date().toISOString() : null }); if ((status || '').toLowerCase() === 'completed') drop('overdue', x => x.task_id === task_id)
    return r
  },
  async reassignTask(task_id, new_worker_id, reason) {
    const r = unwrap(await post(MAIN_URL, { action: 'task', operation: 'reassign', data: { task_id, new_worker_id, reason } }))
    patch('tasks', x => x.task_id === task_id, { assigned_worker_id: new_worker_id }); patch('overdue', x => x.task_id === task_id, { assigned_worker_id: new_worker_id })
    return r
  },
  // These two run Gemini (AI review) inside SNS.
  async incident(x, language) {
    const r = unwrap(await post(MAIN_URL, { action: 'incident', language, data: safeText(x) }))
    const ai = aiOf(r)
    const id = await keepReview('incident', realId(r, /^incident_?id$/i, 'INC'), ai)
    add('incidents', { incident_id: id, created_at: new Date().toISOString(), review_status: 'Open', ...x, ...ai })
    return withId(ai, 'incident_id', id)
  },
  async claim(x, language) {
    const r = unwrap(await post(MAIN_URL, { action: 'reimbursement', language, data: safeText(x) }))
    const ai = aiOf(r)
    const id = await keepReview('claim', realId(r, /^(claim|reimbursement)_?id$/i, 'CLM'), ai)
    add('claims', { claim_id: id, created_at: new Date().toISOString(), review_status: 'Pending', ...x, ...ai })
    const { ai_summary, ...shown } = ai
    return withId(shown.review_summary ? shown : ai, 'claim_id', id)
  },
  // From the "Hearthline Lists" workflow.
  async staff() { return (await appData()).staff || [] },
  async allTasks() { return (await appData()).tasks || [] },
  async updateIncident(id, x) { const r = await admin.updateIncident(id, x); patch('incidents', v => v.incident_id === id, r); return r },
  async updateClaim(id, x) { const r = await admin.updateClaim(id, x); patch('claims', v => v.claim_id === id, r); return r },
  async incidents() { return (await appData()).incidents || [] },
  // Admin edit / delete go straight to Supabase (0 SNS credits). Only admins are allowed (Supabase security rules).
  async updateResident({ resident_id, ...x }) { const r = await admin.updateResident(resident_id, x); patch('residents', v => v.resident_id === resident_id, r); return r },
  async deleteResident(id) {
    await admin.deleteResident(id)
    drop('residents', v => v.resident_id === id); drop('tasks', v => v.resident_id === id); drop('overdue', v => v.resident_id === id)
  },
  async editTask(task_id, x) {
    const r = await admin.updateTask(task_id, x)
    patch('tasks', v => v.task_id === task_id, r); patch('overdue', v => v.task_id === task_id, r)
    return r
  },
  async deleteTask(task_id) { await admin.deleteTask(task_id); drop('tasks', v => v.task_id === task_id); drop('overdue', v => v.task_id === task_id) },
  // Admin review status: kind = 'incident' | 'claim'.
  async review(kind, id, status, by, reason) {
    const at = new Date().toISOString()
    const r = unwrap(await post(LISTS_URL, { action: `${kind}_review`, data: { id, status, by, at, reason: String(reason || '').replace(/["\\\n]/g, ' ') } }))
    const key = kind === 'claim' ? 'claim_id' : 'incident_id'
    patch(kind === 'claim' ? 'claims' : 'incidents', x => x[key] === id, { review_status: status, reviewed_by: by, reviewed_at: at, ...(kind === 'claim' ? { reject_reason: reason || '' } : {}) })
    return r
  },
  async claims() { return (await appData()).claims || [] },
  async report(language) {
    return unwrap(await read(MAIN_URL, { action: 'report', language }))
  },
}
