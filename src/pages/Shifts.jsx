import { useMemo, useState } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang, locale } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { STAFF } from '../lib/config'
import { ErrorBox, Loading, Modal, PageHead, Pill, Toast } from '../components/ui'

export const SHIFTS = [
  { k: 'Morning', time: '7 AM – 3 PM', ic: '☀', from: 7, to: 15 },
  { k: 'Evening', time: '3 PM – 11 PM', ic: '◐', from: 15, to: 23 },
  { k: 'Night', time: '11 PM – 7 AM', ic: '☾', from: 23, to: 7 },
]
export const MIN_PER_SHIFT = 2
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
const monday = d => addDays(d, -((d.getDay() + 6) % 7))

// Which shift is running right now, and its date (night after midnight belongs to yesterday).
export function currentShift(now = new Date()) {
  const h = now.getHours()
  if (h >= 7 && h < 15) return { k: 'Morning', date: iso(now) }
  if (h >= 15 && h < 23) return { k: 'Evening', date: iso(now) }
  return { k: 'Night', date: iso(h < 7 ? addDays(now, -1) : now) }
}

export default function Shifts() {
  const { isAdmin, user } = useAuth()
  return isAdmin ? <Planner /> : <MyShifts me={user?.worker_id} />
}

function Planner() {
  const { t, lang } = useLang()
  const [start, setStart] = useState(() => monday(new Date()))
  const days = [...Array(7)].map((_, i) => addDays(start, i))
  const from = iso(days[0]), to = iso(days[6])
  const list = useLoad(() => api.shifts(from, to), [from])
  const [cell, setCell] = useState(null)
  const [toast, setToast] = useState('')
  const rows = list.data || []
  const at = (w, d) => rows.filter(r => r.worker_id === w && r.work_date === d)
  const count = (d, s) => rows.filter(r => r.work_date === d && r.shift === s).length
  const now = currentShift()
  const fmt = d => d.toLocaleDateString(locale(lang), { weekday: 'short', day: 'numeric' })
  const flash = m => { setToast(m); setTimeout(() => setToast(''), 2500) }
  const ended = (d, s) => s.k !== 'Night' && iso(d) === iso(new Date()) && new Date().getHours() >= s.to
  const gaps = days.filter(d => iso(d) >= iso(new Date())).flatMap(d => SHIFTS.filter(s => !ended(d, s) && count(iso(d), s.k) < MIN_PER_SHIFT).map(s => `${fmt(d)} ${t('sh' + s.k)} (${count(iso(d), s.k)})`))

  return (
    <div className="stack">
      <Toast msg={toast} />
      <PageHead title={t('shiftPlanner')} sub={t('shiftPlannerSub')}>
        <div className="week-nav">
          <button className="btn btn-soft btn-sm" onClick={() => setStart(addDays(start, -7))}>←</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setStart(monday(new Date()))}>{t('thisWeek')}</button>
          <button className="btn btn-soft btn-sm" onClick={() => setStart(addDays(start, 7))}>→</button>
        </div>
      </PageHead>
      <div className="shift-legend">{SHIFTS.map(s => <span key={s.k} className={`sh-chip sh-${s.k}`}>{s.ic} {t('sh' + s.k)} · {s.time}</span>)}</div>
      {gaps.length > 0 && !list.loading && <div className="alert alert-warn"><span>⚠ {t('understaffed')} ({t('minPer')} {MIN_PER_SHIFT}): {gaps.slice(0, 6).join(', ')}{gaps.length > 6 ? ` +${gaps.length - 6}` : ''}</span></div>}
      {list.loading ? <Loading /> : list.error ? <ErrorBox error={list.error} onRetry={list.reload} /> : (
        <div className="panel planner-wrap">
          <table className="planner">
            <thead>
              <tr><th>{t('staff')}</th>{days.map(d => <th key={iso(d)} className={iso(d) === iso(new Date()) ? 'today' : ''}>{fmt(d)}</th>)}</tr>
            </thead>
            <tbody>
              {STAFF.map(p => (
                <tr key={p.id}>
                  <th><b>{p.name}</b><small>{p.role || p.id}</small></th>
                  {days.map(d => {
                    const mine = at(p.id, iso(d))
                    return (
                      <td key={iso(d)} className={mine.length > 1 ? 'double' : ''}>
                        <button className="cell" onClick={() => setCell({ p, d: iso(d), mine })}>
                          {mine.length === 0 ? <span className="cell-off">+</span> : mine.map(m => (
                            <span key={m.shift_id} className={`sh-chip sh-${m.shift} ${now.date === m.work_date && now.k === m.shift ? 'sh-live' : ''}`}>{SHIFTS.find(s => s.k === m.shift)?.ic} {t('sh' + m.shift)}</span>
                          ))}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
              <tr className="cover">
                <th>{t('coverage')}</th>
                {days.map(d => <td key={iso(d)}>{SHIFTS.map(s => { const n = count(iso(d), s.k); return <span key={s.k} className={n < MIN_PER_SHIFT ? 'low' : ''}>{s.ic}{n}</span> })}</td>)}
              </tr>
            </tbody>
          </table>
        </div>
      )}
      {cell && <AssignModal cell={cell} t={t} onClose={() => setCell(null)} onSaved={m => { setCell(null); flash(m); list.reload() }} />}
    </div>
  )
}

function AssignModal({ cell, t, onClose, onSaved }) {
  const [ward, setWard] = useState(cell.mine[0]?.ward || 'Ward 1')
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const has = k => cell.mine.find(m => m.shift === k)
  async function toggle(k) {
    setBusy(k); setErr('')
    try {
      const ex = has(k)
      if (ex) await api.shiftRemove(ex.shift_id)
      else await api.shiftAssign({ worker_id: cell.p.id, work_date: cell.d, shift: k, ward })
      onSaved(ex ? t('shiftRemoved') : t('shiftSaved'))
    } catch { setErr(t('aFailed')) } finally { setBusy('') }
  }
  const other = cell.mine.length > 0
  return (
    <Modal title={`${cell.p.name} · ${cell.d}`} onClose={onClose}>
      <div className="stack">
        <label className="field"><span>{t('ward')}</span>
          <select value={ward} onChange={e => setWard(e.target.value)}>{['Ward 1', 'Ward 2', 'Ward 3'].map(w => <option key={w}>{w}</option>)}</select>
        </label>
        <div className="sh-pick">
          {SHIFTS.map(s => (
            <button key={s.k} className={`sh-opt sh-${s.k} ${has(s.k) ? 'on' : ''}`} disabled={!!busy} onClick={() => toggle(s.k)}>
              <b>{s.ic} {t('sh' + s.k)}</b><small>{s.time}</small>
              <em>{busy === s.k ? '…' : has(s.k) ? `✓ ${t('assigned')} · ${t('tapRemove')}` : t('tapAssign')}</em>
            </button>
          ))}
        </div>
        {other && <p className="muted small">⚠ {t('doubleWarn')}</p>}
        {err && <p className="err">{err}</p>}
      </div>
    </Modal>
  )
}

const order = r => SHIFTS.findIndex(s => s.k === r.shift)
function MyShifts({ me }) {
  const { t, lang } = useLang()
  // After midnight, last night's shift is still running, so start from its date.
  const from = currentShift().date, to = iso(addDays(new Date(), 13))
  const list = useLoad(() => api.shifts(from, to, me), [me])
  const rows = useMemo(() => (list.data || []).slice().sort((a, b) => a.work_date.localeCompare(b.work_date) || order(a) - order(b)), [list.data])
  const now = currentShift()
  return (
    <div className="stack">
      <PageHead title={t('myShifts')} sub={t('myShiftsSub')} />
      {list.loading ? <Loading /> : list.error ? <ErrorBox error={list.error} onRetry={list.reload} /> : rows.length === 0 ? <p className="empty">{t('noShifts')}</p> : (
        <ul className="my-shifts">
          {rows.map(r => {
            const s = SHIFTS.find(x => x.k === r.shift)
            const live = now.date === r.work_date && now.k === r.shift
            return (
              <li key={r.shift_id} className={`panel my-shift sh-${r.shift} ${live ? 'sh-live' : ''}`}>
                <span className="ms-ic">{s?.ic}</span>
                <div><b>{new Date(r.work_date).toLocaleDateString(locale(lang), { weekday: 'long', day: 'numeric', month: 'short' })}</b>
                  <small>{t('sh' + r.shift)} · {s?.time} · {r.ward}</small></div>
                {live && <Pill kind="ok">{t('onShiftNow')}</Pill>}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
