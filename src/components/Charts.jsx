import { useState } from 'react'
import { useLang, locale } from '../lib/i18n'
import { isDone, isOverdue, isCancelled } from '../lib/tasks'

// Status colours carry a label next to them, never colour alone.
const STATUS = [
  { k: 'done', label: 'completed', color: 'var(--c-ok)' },
  { k: 'prog', label: 'inProgress', color: 'var(--c-info)' },
  { k: 'pend', label: 'pending', color: 'var(--c-warn)' },
  { k: 'late', label: 'overdue', color: 'var(--c-bad)' },
]
const bucket = x => isDone(x) ? 'done' : isOverdue(x) ? 'late' : (x.status || '').toLowerCase() === 'in progress' ? 'prog' : 'pend'

export function TaskRing({ tasks: list }) {
  const tasks = list.filter(x => !isCancelled(x))
  const { t } = useLang()
  const counts = Object.fromEntries(STATUS.map(s => [s.k, 0]))
  tasks.forEach(x => { counts[bucket(x)]++ })
  const total = tasks.length
  const pct = total ? Math.round((counts.done / total) * 100) : 0
  const R = 52, C = 2 * Math.PI * R
  let off = 0
  return (
    <div className="ring-wrap">
      <svg viewBox="0 0 140 140" className="ring" role="img" aria-label={`${pct}% ${t('completed')}`}>
        <circle cx="70" cy="70" r={R} className="ring-bg" />
        {STATUS.map(s => {
          const len = total ? (counts[s.k] / total) * C : 0
          if (!len) return null
          const gap = Math.min(3, len / 2)
          const el = (
            <circle key={s.k} cx="70" cy="70" r={R} fill="none" stroke={s.color} strokeWidth="14" strokeLinecap="butt"
              strokeDasharray={`${Math.max(0, len - gap)} ${C}`} strokeDashoffset={-off} transform="rotate(-90 70 70)" className="ring-seg">
              <title>{t(s.label)}: {counts[s.k]}</title>
            </circle>
          )
          off += len
          return el
        })}
        <text x="70" y="68" textAnchor="middle" className="ring-num">{pct}%</text>
        <text x="70" y="88" textAnchor="middle" className="ring-sub">{t('completed')}</text>
      </svg>
      <ul className="legend">
        {STATUS.map(s => <li key={s.k}><i style={{ background: s.color }} />{t(s.label)}<b>{counts[s.k]}</b></li>)}
      </ul>
    </div>
  )
}

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function WeekBars({ tasks }) {
  const { t, lang } = useLang()
  const [table, setTable] = useState(false)
  const now = new Date()
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setDate(now.getDate() - 3 + i); return d })
  const rows = days.map(d => {
    const key = iso(d)
    const list = tasks.filter(x => x.due_date === key && !isCancelled(x))
    const done = list.filter(isDone).length
    return { key, label: d.toLocaleDateString(locale(lang), { weekday: 'short' }), day: d.getDate(), done, open: list.length - done, today: key === iso(now) }
  })
  const max = Math.max(1, ...rows.map(r => r.done + r.open))
  const H = 120
  return (
    <div>
      {table ? (
        <table className="mini-table">
          <thead><tr><th /><th>{t('doneLabel')}</th><th>{t('openLabel')}</th></tr></thead>
          <tbody>{rows.map(r => <tr key={r.key}><td>{r.label} {r.day}</td><td>{r.done}</td><td>{r.open}</td></tr>)}</tbody>
        </table>
      ) : (
        <div className="bars" style={{ height: H + 40 }}>
          {rows.map(r => {
            const hd = (r.done / max) * H, ho = (r.open / max) * H
            return (
              <div key={r.key} className={`bar-col ${r.today ? 'today' : ''}`} title={`${r.label} ${r.day}: ${r.done} ${t('doneLabel')}, ${r.open} ${t('openLabel')}`}>
                <span className="bar-val">{r.done + r.open || ''}</span>
                <div className="bar-stack" style={{ height: H }}>
                  {ho > 0 && <span className="bar open" style={{ height: ho }} />}
                  {hd > 0 && <span className="bar done" style={{ height: hd }} />}
                </div>
                <small>{r.label}<br />{r.day}</small>
              </div>
            )
          })}
        </div>
      )}
      <div className="chart-foot">
        <ul className="legend row"><li><i style={{ background: 'var(--c-ok)' }} />{t('doneLabel')}</li><li><i style={{ background: 'var(--c-open)' }} />{t('openLabel')}</li></ul>
        <button className="linkish" onClick={() => setTable(v => !v)}>{table ? '▥' : t('chartTableView')}</button>
      </div>
    </div>
  )
}

// Small donut: incidents by type (0 credits, from loaded data).
const DONUT_COLORS = ['#3B8C9F', '#6FB6C6', '#E07A55', '#E3A73A', '#8E7CC3', '#BFBFBF']
export function IncidentDonut({ incidents }) {
  const { t } = useLang()
  const CK = { Fall: 'fall', Medication: 'medicationErr', Behaviour: 'behaviour', Injury: 'injury', Illness: 'illness', Other: 'otherCat' }
  const c = {}
  ;(incidents || []).forEach(x => { const k = x.category || 'Other'; c[k] = (c[k] || 0) + 1 })
  const rows = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 6)
  const total = rows.reduce((s, r) => s + r[1], 0)
  if (!total) return <p className="muted small">{t('noIncidentsYet')}</p>
  let off = 0
  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 42 42" width="110" height="110">
        <circle cx="21" cy="21" r="15.9" fill="none" stroke="rgba(127,127,127,.15)" strokeWidth="6" />
        {rows.map(([k, v], i) => { const len = (v / total) * 100; const el = <circle key={k} cx="21" cy="21" r="15.9" fill="none" stroke={DONUT_COLORS[i]} strokeWidth="6" strokeDasharray={`${len} ${100 - len}`} strokeDashoffset={25 - off} />; off += len; return el })}
        <text x="21" y="23.5" textAnchor="middle" fontSize="8" fontWeight="800" fill="currentColor">{total}</text>
      </svg>
      <ul className="donut-legend">{rows.map(([k, v], i) => <li key={k}><i style={{ background: DONUT_COLORS[i] }} />{t(CK[k] || 'otherCat')} <b>{v}</b></li>)}</ul>
    </div>
  )
}
