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
  try {
    const list = await api.allTasks()
    return workerId ? list.filter(x => x.assigned_worker_id === workerId) : list
  } catch { /* fall back to one call per staff member */ }
  const ids = workerId ? [workerId] : STAFF.map(s => s.id)
  const lists = await Promise.all(ids.map(id => api.tasks(id)))
  return lists.flat()
}

export function isDone(task) {
  return (task.status || '').toLowerCase() === 'completed'
}

export function isOverdue(task) {
  if (isDone(task) || !task.due_date) return false
  const due = new Date(`${task.due_date}T${task.due_time || '23:59'}`)
  return due < new Date()
}

export function sortTasks(list) {
  return [...list].sort((a, b) => (isDone(a) - isDone(b)) || `${a.due_date}${a.due_time}`.localeCompare(`${b.due_date}${b.due_time}`))
}
