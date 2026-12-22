import { STAFF } from './config'
import { api } from './api'

export const staffName = id => STAFF.find(s => s.id === id)?.name || id || '—'

// Swap the fallback staff list for the real one from the backend.
export async function loadStaff() {
  const rows = await api.staff()
  const list = rows.filter(r => r.worker_id).map(r => ({ id: r.worker_id, name: r.full_name || r.worker_id, role: r.role }))
  if (list.length) STAFF.splice(0, STAFF.length, ...list)
  return STAFF
}

export async function loadTasks(user, isAdmin, workerId) {
  if (!isAdmin) return api.tasks(user.worker_id)
  const list = await api.allTasks()
  return workerId ? list.filter(x => x.assigned_worker_id === workerId) : list
}

export function isDone(task) {
  return (task.status || '').toLowerCase() === 'completed'
}

export const GRACE_MIN = 30

export const isCancelled = task => (task.status || '').toLowerCase() === 'cancelled'

// Still to do: not finished and not cancelled.
export const isOpen = task => !isDone(task) && !isCancelled(task)

const pad = n => String(n).padStart(2, '0')
// The calendar day here, for a date or a database timestamp (those are in UTC).
export const localDay = v => {
  if (!v) return ''
  if (typeof v === 'string' && v.length === 10) return v
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function isOverdue(task) {
  if (isDone(task) || isCancelled(task) || !task.due_date) return false
  // 30-minute grace period so a caregiver isn't flagged the minute a task's time passes.
  const due = new Date(`${task.due_date}T${task.due_time || '23:59'}`)
  return due.getTime() + GRACE_MIN * 60000 < Date.now()
}

// Finished, but after the due time plus the grace period.
export const isDoneLate = task => isDone(task) && !!task.completed_at && !!task.due_date
  && new Date(task.completed_at).getTime() > new Date(`${task.due_date}T${task.due_time || '23:59'}`).getTime() + GRACE_MIN * 60000

// On-time score: of the tasks due so far, how many were finished on time. Cancelled tasks don't count.
export function onTimeScore(tasks) {
  const today = localDay(new Date())
  const due = tasks.filter(x => x.due_date && x.due_date <= today && (isDone(x) || isOverdue(x)))
  const good = due.filter(x => isDone(x) && !isDoneLate(x)).length
  return { due: due.length, good, doneLate: due.filter(isDoneLate).length, done: due.filter(isDone).length, score: due.length ? Math.round((good / due.length) * 100) : 100 }
}

export function sortTasks(list) {
  return [...list].sort((a, b) => (!isOpen(a) - !isOpen(b)) || `${a.due_date}${a.due_time}`.localeCompare(`${b.due_date}${b.due_time}`))
}
