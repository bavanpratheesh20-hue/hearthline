// Admin review status for incidents (Open / Reviewed / Closed) and claims
// (Pending = to check / Returned / Checked / Sent to insurer). Saved to Supabase (review_status column) through
// the Hearthline Lists workflow; a copy in this browser shows the change at once.
import { api } from './api'
const KEY = 'hearthline.reviews'
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
// 'Pending Review' is the database default (not reviewed yet), so it counts as Open / Pending.
const fromRow = row => (row?.review_status && !/^pending/i.test(row.review_status) ? { status: row.review_status, by: row.reviewed_by, at: row.reviewed_at, reason: row.reject_reason, history: row.history || [{ status: row.review_status, by: row.reviewed_by, at: row.reviewed_at, reason: row.reject_reason }] } : null)
// The newest decision wins: the copy in this browser, or a later one another admin saved.
export const getReview = (id, row) => {
  const mine = read()[id]
  if (mine && row?.reviewed_at && new Date(row.reviewed_at) > new Date(mine.at)) return fromRow(row)
  return mine || fromRow(row)
}
// The home only checks a claim; the insurance company decides it. Older records said Approved / Rejected.
const OLD = { Approved: 'Checked', Rejected: 'Returned' }
export const claimStatus = x => { const s = getReview(x.claim_id, x)?.status || 'Pending'; return OLD[s] || s }
export async function saveReview(kind, id, status, by, reason, row) {
  await api.review(kind, id, status, by, reason)
  return setReview(id, status, by, reason, row)
}
function setReview(id, status, by, reason, row) {
  const all = read(), prev = all[id] || fromRow(row), at = new Date().toISOString()
  all[id] = { status, by, at, reason: reason || '', history: [...(prev?.history || []), { status, by, at, ...(reason ? { reason } : {}) }] }
  localStorage.setItem(KEY, JSON.stringify(all)); return all[id]
}
// Who filed a record: worker id if saved, else the name typed on the form.
export const isMine = (row, user) => !!user && ((row.reporter_id || row.filed_by) ? (row.reporter_id || row.filed_by) === user.worker_id : (row.reported_by || row.submitted_by) === user.full_name)
export const SEVERITY = [
  { v: 'Low', k: 'sevLow', kind: 'ok', hint: 'sevLowHint' },
  { v: 'Medium', k: 'sevMedium', kind: 'info', hint: 'sevMediumHint' },
  { v: 'High', k: 'sevHigh', kind: 'warn', hint: 'sevHighHint' },
  { v: 'Critical', k: 'sevCritical', kind: 'bad', hint: 'sevCriticalHint' },
]
export const sevOf = v => SEVERITY.find(s => s.v === v) || null
