// Admin review status for incidents (Open / Reviewed / Closed) and claims
// (Pending / Approved / Rejected). The backend has no route for this yet, so it
// is kept in this browser. Move it to Supabase when a route is added.
const KEY = 'hearthline.reviews'
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
export const getReview = id => read()[id] || null
export function setReview(id, status, by) {
  const all = read(); all[id] = { status, by, at: new Date().toISOString() }
  localStorage.setItem(KEY, JSON.stringify(all)); return all[id]
}
export const SEVERITY = [
  { v: 'Low', k: 'sevLow', kind: 'ok', hint: 'sevLowHint' },
  { v: 'Medium', k: 'sevMedium', kind: 'info', hint: 'sevMediumHint' },
  { v: 'High', k: 'sevHigh', kind: 'warn', hint: 'sevHighHint' },
  { v: 'Critical', k: 'sevCritical', kind: 'bad', hint: 'sevCriticalHint' },
]
export const sevOf = v => SEVERITY.find(s => s.v === v) || null
