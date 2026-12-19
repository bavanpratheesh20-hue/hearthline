import { MAIN_URL, LOGIN_URL, LISTS_URL, SOS_URL, SHIFTS_URL, SAVER_MODE, CACHE_MS, SUPABASE_URL, SUPABASE_ANON_KEY } from './config'

import { isDemo, demoPost } from './demo' // DEMO

async function post(url, body) {
  if (!/list|report|compliance/.test(String(body?.action)) && body?.operation !== 'list') cache.clear()
  if (isDemo()) return demoPost(body) // DEMO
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

function onlyMine(rows) {
  let u = null
  try { u = JSON.parse(localStorage.getItem('hearthline.user')) } catch { /* signed out */ }
  if (!u || (u.role || '').toLowerCase() === 'admin') return rows
  return rows.filter(r => r.assigned_caregiver === u.worker_id)
}

// Supabase Auth: check email + password, then read this user's own row in "profiles"
// (role + worker_id). Row Level Security lets a user read only their own profile.
async function supabaseLogin(email, password) {
  const h = { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' }
  let res
  try {
    res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, { method: 'POST', headers: h, body: JSON.stringify({ email, password }) })
  } catch { throw new Error('network') }
  if (res.status === 400 || res.status === 401) return null // wrong email or password
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const s = await res.json()
  try {
    res = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${s.user.id}&select=full_name,role,worker_id,email`, { headers: { ...h, Authorization: `Bearer ${s.access_token}` } })
  } catch { throw new Error('network') }
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const p = (await res.json())[0]
  return p ? { ...p, email: p.email || s.user.email } : null
}

const asList = v => (Array.isArray(v) ? v : v ? [v] : [])

export const api = {
  async shifts(from, to, worker_id) { return asList(unwrap(await read(SHIFTS_URL, { action: 'list', data: { from, to, ...(worker_id ? { worker_id } : {}) } }))) },
  async shiftAssign(data) { return unwrap(await post(SHIFTS_URL, { action: 'assign', data })) },
  async shiftRemove(shift_id) { return unwrap(await post(SHIFTS_URL, { action: 'remove', data: { shift_id } })) },
  async alerts() { return asList(unwrap(await post(SOS_URL, { action: 'list' }))) },
  async alertCreate(data) { return unwrap(await post(SOS_URL, { action: 'create', data })) },
  async alertReply(alert_id, by, by_id, text) { return unwrap(await post(SOS_URL, { action: 'reply', data: { alert_id, by, by_id, text } })) },
  async alertStatus(alert_id, status, by) { return unwrap(await post(SOS_URL, { action: 'status', data: { alert_id, status, by } })) },
  async login(email, password) {
    if (SUPABASE_ANON_KEY && !isDemo()) return supabaseLogin(email, password)
    const rows = asList(unwrap(await post(LOGIN_URL, { email, password })))
    return rows[0] || null
  },
  // Caregivers only see the residents assigned to them (admins see everyone).
  async residents() {
    return onlyMine(asList(unwrap(await read(MAIN_URL, { action: 'resident_list' }))))
  },
  async resident(resident_id) {
    return onlyMine(asList(unwrap(await read(MAIN_URL, { action: 'resident_list', data: { resident_id } }))))[0] || null
  },
  async addResident(data) {
    return unwrap(await post(MAIN_URL, { action: 'resident', data }))
  },
  async tasks(assigned_worker_id) {
    return asList(unwrap(await read(MAIN_URL, { action: 'task', operation: 'list', data: { assigned_worker_id } })))
  },
  async addTask(data) {
    return unwrap(await post(MAIN_URL, { action: 'task', operation: 'create', data }))
  },
  async updateTask(task_id, status) {
    return unwrap(await post(MAIN_URL, { action: 'task', operation: 'update', data: { task_id, status } }))
  },
  async reassignTask(task_id, new_worker_id, reason) {
    return unwrap(await post(MAIN_URL, { action: 'task', operation: 'reassign', data: { task_id, new_worker_id, reason } }))
  },
  async incident(data, language) {
    return unwrap(await post(MAIN_URL, { action: 'incident', language, data }))
  },
  async claim(data, language) {
    return unwrap(await post(MAIN_URL, { action: 'reimbursement', language, data }))
  },
  async compliance() {
    return asList(unwrap(await read(MAIN_URL, { action: 'compliance' })))
  },
  // From the "Hearthline Lists" workflow.
  async staff() { return asList(unwrap(await read(LISTS_URL, { action: 'staff_list' }))) },
  async allTasks() { return asList(unwrap(await read(LISTS_URL, { action: 'task_list' }))) },
  async incidents() { return asList(unwrap(await read(LISTS_URL, { action: 'incident_list' }))) },
  async updateResident(data) { return unwrap(await post(LISTS_URL, { action: 'resident_update', data })) },
  // Admin review status: kind = 'incident' | 'claim'.
  async review(kind, id, status, by, reason) { return unwrap(await post(LISTS_URL, { action: `${kind}_review`, data: { id, status, by, at: new Date().toISOString(), ...(reason ? { reason } : {}) } })) },
  async claims() { return asList(unwrap(await read(LISTS_URL, { action: 'claim_list' }))) },
  async report(language) {
    return unwrap(await read(MAIN_URL, { action: 'report', language }))
  },
}
