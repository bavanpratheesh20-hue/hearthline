// In-app notifications, built only from data the app already has (no backend, 0 SNS credits).
import { isDone, isOverdue, isCancelled, staffName } from './tasks'
import { claimStatus, getReview, isMine } from './reviews'

const DEV = 'hearthline.deviceAlerts'
const canNotify = () => typeof window !== 'undefined' && 'Notification' in window
export const deviceState = () => (!canNotify() ? 'none' : Notification.permission === 'denied' ? 'blocked' : Notification.permission === 'granted' && localStorage.getItem(DEV) === '1' ? 'on' : 'off')

export async function setDevice(on) {
  if (on && canNotify() && (await Notification.requestPermission()) === 'granted') {
    localStorage.setItem(DEV, '1')
    navigator.serviceWorker?.register('/sw.js').catch(() => {})
  } else localStorage.removeItem(DEV)
  return deviceState()
}

// Pop-up on the phone or laptop, once per item. Android needs the service worker to show it.
const sent = new Set()
export async function deviceNotify(id, title, body) {
  if (deviceState() !== 'on' || sent.has(id)) return
  sent.add(id)
  const opt = { body, tag: String(id), icon: '/favicon.svg' }
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) await reg.showNotification(title, opt)
    else new Notification(title, opt)
  } catch { /* this browser can't show pop-ups */ }
}

const SOON_MIN = 30
const recent = v => v && Date.now() - new Date(v) < 3 * 864e5

export function buildNotices({ d, leaves, alerts, user, isAdmin, t }) {
  const me = user?.worker_id
  const name = id => (d?.residents || []).find(r => r.resident_id === id)?.full_name || id
  const out = alerts.map(a => ({ id: `a-${a.alert_id}`, tone: a.kind === 'sos' || a.type === 'Emergency' ? 'bad' : 'info', kind: a.kind === 'sos' ? 'SOS' : a.type, title: [a.type, a.location].filter(Boolean).join(' · '), sub: a.message || a.from_name, at: a.created_at, alert: a.alert_id }))
  for (const x of d?.tasks || []) {
    if (isDone(x) || isCancelled(x) || (!isAdmin && x.assigned_worker_id !== me)) continue
    const due = new Date(`${x.due_date}T${x.due_time || '23:59'}`)
    const mins = (due - Date.now()) / 60000
    const late = isOverdue(x)
    if (!late && mins > SOON_MIN) continue
    if (!late && isAdmin) continue
    out.push({ id: `${late ? 'late' : 'soon'}-${x.task_id}-${x.due_date}`, tone: late ? 'bad' : 'warn', kind: t(late ? 'ntOverdue' : 'ntSoon'), title: x.task_title || x.task_id, sub: `${name(x.resident_id)}${isAdmin ? ` · ${staffName(x.assigned_worker_id)}` : ''}`, at: due.toISOString(), to: '/app/tasks', push: !isAdmin })
  }
  if (isAdmin) {
    for (const x of d?.incidents || []) if (recent(x.created_at) && (getReview(x.incident_id, x)?.status || 'Open') === 'Open') out.push({ id: `i-${x.incident_id}`, tone: 'warn', kind: t('ntIncident'), title: x.category || x.incident_id, sub: name(x.resident_id), at: x.created_at, to: `/app/incidents/${x.incident_id}` })
    for (const x of d?.claims || []) if (recent(x.created_at) && claimStatus(x) === 'Pending') out.push({ id: `c-${x.claim_id}`, tone: 'info', kind: t('ntClaim'), title: `${x.claim_category || ''} ₹${x.claim_amount ?? ''}`, sub: name(x.resident_id), at: x.created_at, to: `/app/claims/${x.claim_id}` })
    for (const x of leaves) if (x.status === 'Pending') out.push({ id: `l-${x.id}`, tone: 'info', kind: t('ntLeave'), title: x.full_name || staffName(x.worker_id), sub: x.kind || '', at: x.created_at, to: '/app/leave' })
  } else {
    for (const x of d?.claims || []) if (isMine(x, user) && claimStatus(x) === 'Returned') { const rv = getReview(x.claim_id, x); if (recent(rv?.at)) out.push({ id: `cr-${x.claim_id}-${rv.at}`, tone: 'warn', kind: t('stReturned'), title: `${x.claim_category || ''} ₹${x.claim_amount ?? ''}`, sub: rv.reason || name(x.resident_id), at: rv.at, to: `/app/claims/${x.claim_id}` }) }
    for (const x of leaves) if (x.status !== 'Pending' && recent(x.decided_at || x.created_at)) out.push({ id: `l-${x.id}-${x.status}`, tone: x.status === 'Approved' ? 'ok' : 'bad', kind: t('ntLeaveDone'), title: t(x.status === 'Approved' ? 'lvApproved' : 'lvRejected'), sub: x.admin_note || '', at: x.decided_at || x.created_at, to: '/app/leave' })
  }
  return out.sort((a, b) => (b.alert ? 1 : 0) - (a.alert ? 1 : 0) || String(b.at).localeCompare(String(a.at)))
}
