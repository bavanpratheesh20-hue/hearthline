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

export function isOverdue(task) {
  if (isDone(task) || isCancelled(task) || !task.due_date) return false
  // 30-minute grace period so a caregiver isn't flagged the minute a task's time passes.
  const due = new Date(`${task.due_date}T${task.due_time || '23:59'}`)
  return due.getTime() + GRACE_MIN * 60000 < Date.now()
}

export function sortTasks(list) {
  return [...list].sort((a, b) => (isDone(a) - isDone(b)) || `${a.due_date}${a.due_time}`.localeCompare(`${b.due_date}${b.due_time}`))
}
