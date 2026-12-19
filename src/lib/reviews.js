// Admin review status for incidents (Open / Reviewed / Closed) and claims
// (Pending / Approved / Rejected). Saved to Supabase (review_status column) through
// the Hearthline Lists workflow; a copy in this browser shows the change at once.
import { api } from './api'
const KEY = 'hearthline.reviews'
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
export const getReview = (id, row) => read()[id] || (row?.review_status ? { status: row.review_status, by: row.reviewed_by, at: row.reviewed_at } : null)
export async function saveReview(kind, id, status, by) {
  await api.review(kind, id, status, by)
  return setReview(id, status, by)
}
function setReview(id, status, by) {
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
