// Direct calls to Supabase with the PUBLIC anon key. Row Level Security decides what each user may do.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config'

const TOK = 'hearthline.session'
const H = { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' }
const save = s => localStorage.setItem(TOK, JSON.stringify({ access_token: s.access_token, refresh_token: s.refresh_token }))
const load = () => { try { return JSON.parse(localStorage.getItem(TOK)) } catch { return null } }
export const clearSession = () => localStorage.removeItem(TOK)

async function call(path, opts = {}) {
  let res
  try { res = await fetch(SUPABASE_URL + path, { ...opts, headers: { ...H, ...(opts.headers || {}) } }) } catch { throw new Error('network') }
  const text = await res.text()
  let body = null
  try { body = text ? JSON.parse(text) : null } catch { body = text }
  if (!res.ok) { const e = new Error(body?.msg || body?.message || body?.error_description || `HTTP ${res.status}`); e.status = res.status; e.body = body; throw e }
  return body
}

async function profileFor(s) {
  const rows = await call(`/rest/v1/profiles?id=eq.${s.user.id}&select=full_name,role,worker_id,email`, { headers: { Authorization: `Bearer ${s.access_token}` } })
  return rows[0] ? { ...rows[0], email: rows[0].email || s.user.email } : null
}

// Returns the user, or null for a wrong email/password.
export async function signInEmail(email, password) {
  let s
  try { s = await call('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) }) } catch (e) {
    if (e.status === 400 || e.status === 401) { if (/confirm/i.test(e.message)) throw new Error('notConfirmed'); return null }
    throw e
  }
  save(s)
  return profileFor(s)
}

// Create an account. Works only for emails the admin has invited.
// Returns { user } when signed straight in, or { confirm: true } when Supabase sent a confirmation email.
export async function signUpEmail(email, password) {
  let s
  try { s = await call('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email, password }) }) } catch (e) {
    if (/database error|not_invited/i.test(e.message)) throw new Error('notInvited')
    if (/already/i.test(e.message)) throw new Error('alreadyUser')
    throw e
  }
  if (s?.access_token) { save(s); return { user: await profileFor(s) } }
  return { confirm: true }
}

// Signed-in request with automatic token refresh.
async function authed(path, opts = {}) {
  const s = load()
  if (!s) throw new Error('signInAgain')
  const go = tok => call(path, { ...opts, headers: { Authorization: `Bearer ${tok}`, ...(opts.headers || {}) } })
  try { return await go(s.access_token) } catch (e) {
    if (e.status !== 401) throw e
    const n = await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh_token }) }).catch(() => null)
    if (!n) throw new Error('signInAgain')
    save(n); return go(n.access_token)
  }
}

// Keeps the AI review (made by Gemini in SNS) in the database. Returns the real record ID. Signed-in users only (supabase/ai-review.sql).
export const saveAiReview = (kind, rid, f) => authed('/rest/v1/rpc/save_ai_review_id', { method: 'POST', body: JSON.stringify({ kind, rid, f }) })

export const invites = {
  list: () => authed('/rest/v1/staff_invites?select=*&order=invited_at.desc'),
  people: () => authed('/rest/v1/profiles?select=email,full_name,role,worker_id'),
  add: inv => authed('/rest/v1/staff_invites', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ ...inv, email: inv.email.trim().toLowerCase() }) }),
  remove: email => authed(`/rest/v1/staff_invites?email=eq.${encodeURIComponent(email)}`, { method: 'DELETE' }),
}

// ===== Admin edit / delete: straight to Supabase, 0 SNS credits. =====
// Row Level Security (supabase-admin-edit.sql) lets only users whose profile role is Admin change these rows.
// If Supabase changes nothing (not admin, or row gone), it returns no rows and we say "not allowed".
const enc = encodeURIComponent
async function change(table, key, id, method, body) {
  const rows = await authed(`/rest/v1/${table}?${key}=eq.${enc(id)}`, { method, headers: { Prefer: 'return=representation' }, ...(body ? { body: JSON.stringify(body) } : {}) })
  if (!Array.isArray(rows) || !rows.length) throw new Error('notAllowed')
  return rows[0]
}
function friendly(e) {
  // 23503 = another record still points to this one (e.g. incidents for this resident).
  if (e?.body?.code === '23503') throw new Error('inUse')
  if (e?.status === 401 || e?.status === 403 || e?.body?.code === '42501') throw new Error('notAllowed')
  throw e
}
export const admin = {
  // The resident just added through SNS, whose reply does not include the saved row.
  newestResident: async full_name => {
    const [r] = await authed(`/rest/v1/Residents?full_name=eq.${enc(full_name)}&order=created_at.desc&limit=1`)
    return r && Date.now() - new Date(r.created_at) < 10 * 60000 ? r : null
  },
  updateResident: (id, x) => change('Residents', 'resident_id', id, 'PATCH', x).catch(friendly),
  // The resident's tasks go first, so nothing is left pointing to a deleted resident.
  // Incidents and claims are never deleted (care-home audit trail).
  deleteResident: async id => {
    await authed(`/rest/v1/Tasks?resident_id=eq.${enc(id)}`, { method: 'DELETE' }).catch(friendly)
    return change('Residents', 'resident_id', id, 'DELETE').catch(friendly)
  },
  updateIncident: (id, x) => change('Incidents', 'incident_id', id, 'PATCH', x).catch(friendly),
  updateClaim: (id, x) => change('Reimbursements', 'claim_id', id, 'PATCH', x).catch(friendly),
  updateTask: (id, x) => change('Tasks', 'task_id', id, 'PATCH', x).catch(friendly),
  deleteTask: id => change('Tasks', 'task_id', id, 'DELETE').catch(friendly),
}

// ===== Leave and permission requests: straight to Supabase (table leave_requests), 0 SNS credits. =====
// RLS (supabase-leave.sql): staff see and add their own; only admins approve or reject.
export const leave = {
  list: () => authed('/rest/v1/leave_requests?select=*&order=created_at.desc&limit=200'),
  pending: () => authed('/rest/v1/leave_requests?select=id&status=eq.Pending'),
  add: r => authed('/rest/v1/leave_requests', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(r) }).catch(friendly),
  decide: (id, status, admin_note) => change('leave_requests', 'id', id, 'PATCH', { status, admin_note: admin_note || null }).catch(friendly),
  withdraw: id => change('leave_requests', 'id', id, 'DELETE').catch(friendly),
}
