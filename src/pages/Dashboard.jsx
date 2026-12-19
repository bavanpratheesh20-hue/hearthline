import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, clearData } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { useCountUp } from '../lib/useCountUp'
import { loadTasks, isDone, isOverdue, sortTasks, staffName } from '../lib/tasks'
import { ErrorBox, Loading, Modal, Pill, Toast } from '../components/ui'
import { TaskRing, WeekBars } from '../components/Charts'
import { Reassign } from './Tasks'
import { STAFF } from '../lib/config'
import { riskOf, initials } from '../lib/risk'
import { readLog } from '../lib/localLog'
import MyShift from './MyShift'
import Greeting from '../components/Greeting'
import { currentShift } from './Shifts'

function useClock() {
  const [d, setD] = useState(() => new Date())
  useEffect(() => { const id = setInterval(() => setD(new Date()), 30000); return () => clearInterval(id) }, [])
  return d
}

const num = v => { const n = Number(String(v ?? '').trim()); return Number.isFinite(n) && String(v ?? '').trim() !== '' ? n : null }

function Tile({ label, value, tone, icon, i, loading, hint, onOpen }) {
  const n = useCountUp(value)
  return (
    <button type="button" onClick={onOpen} className={`tile rise tile-${tone || 'teal'}`} style={{ '--i': i }}>
      <span className="tile-ic" aria-hidden="true">{icon}</span>
      <small>{label}</small>
      <b>{loading ? '…' : value == null ? '—' : n}</b>
      {hint && !loading && <em className="tile-hint">{hint}</em>}
    </button>
  )
}

export default function Dashboard() {
  const { isAdmin } = useAuth()
  return isAdmin ? <AdminHome /> : <MyShift />
}

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const ago = (d, lang) => {
  const m = Math.round((Date.now() - new Date(d).getTime()) / 60000)
  if (!Number.isFinite(m)) return ''
  const rtf = new Intl.RelativeTimeFormat(lang === 'ta' ? 'ta' : 'en', { numeric: 'auto' })
  if (Math.abs(m) < 60) return rtf.format(-m, 'minute')
  if (Math.abs(m) < 1440) return rtf.format(-Math.round(m / 60), 'hour')
  return rtf.format(-Math.round(m / 1440), 'day')
}

function AdminHome() {
  const { user } = useAuth()
  const { t, lang } = useLang()
  const [aiLang, setAiLang] = useState(lang)
  useEffect(() => { setAiLang(lang) }, [lang])

  const [wantAi, setWantAi] = useState(false) // AI summary runs Gemini in SNS, so only on request
  const stats = useLoad(() => (wantAi ? api.report(aiLang) : Promise.resolve(null)), [aiLang, wantAi])
  const tasks = useLoad(() => loadTasks(user, true), [user?.worker_id])
  const comp = useLoad(() => api.compliance(), [])
  const res = useLoad(() => api.residents(), [])
  const incs = useLoad(() => api.incidents().catch(() => null), [])
  const clms = useLoad(() => api.claims().catch(() => null), [])
  const cur = currentShift()
  const onNow = useLoad(() => api.shifts(cur.date, cur.date).catch(() => []), [cur.date])
  const [last, setLast] = useState({})
  const [moving, setMoving] = useState(null)
  const [toast, setToast] = useState('')
  useEffect(() => { if (stats.data && typeof stats.data === 'object') setLast(stats.data) }, [stats.data])

  const s = { ...last, total_residents: res.data?.length ?? last.total_residents, total_incidents: incs.data?.length ?? last.total_incidents, total_reimbursements: clms.data?.length ?? last.total_reimbursements }
  const all = tasks.data || []
  const residents = res.data || []
  const openList = all.filter(x => !isDone(x))
  const overdueList = sortTasks(all.filter(isOverdue))
  const compList = comp.data || []
  const highRes = residents.filter(r => riskOf(r, all) === 'high')
  const resName = id => residents.find(r => r.resident_id === id)?.full_name || id
  // Overdue is counted from the live task list, because the backend summary can lag.
  const alertCount = tasks.loading || comp.loading ? null : Math.max(compList.length, overdueList.length)

  const tiles = [
    { k: 'totalResidents', v: num(s.total_residents), to: 'residents', icon: '⌂', loading: stats.loading && s.total_residents == null,
      hint: res.loading ? '' : highRes.length ? `${highRes.length} ${t('hintNeedWatch')}` : t('hintAllGood') },
    { k: 'openTasksTile', v: tasks.loading ? null : openList.length, to: 'tasks', icon: '✓', tone: 'amber', loading: tasks.loading,
      hint: overdueList.length ? `${overdueList.length} ${t('hintOverdue')}` : t('hintAllGood') },
    { k: 'incidentsLogged', v: num(s.total_incidents), to: 'incidents', icon: '△', tone: 'sky', loading: stats.loading && s.total_incidents == null,
      hint: incs.data ? `${incs.data.filter(x => (x.created_at || x.incident_date || '').slice(0, 10) === iso(new Date())).length} ${t('hintToday')}` : num(s.total_reimbursements) != null ? `${num(s.total_reimbursements)} ${t('hintClaims')}` : '' },
    { k: 'alerts', v: alertCount, to: 'compliance', icon: '!', tone: alertCount ? 'red' : 'green', loading: alertCount == null,
      hint: compList.length ? `${compList.length} ${t('hintCompliance')}` : t('hintAllGood') },
  ]
  const summary = stats.data && typeof stats.data === 'object' ? stats.data.ai_summary : typeof stats.data === 'string' ? stats.data : ''

  // One list for everything that needs a person now.
  const overdueIds = new Set(overdueList.map(x => x.task_id))
  const attention = [
    ...overdueList.map(x => ({ key: x.task_id, tone: 'bad', icon: '⏰', title: x.task_title || x.task_id, sub: `${t('overdueBy')} · ${x.due_date} ${x.due_time?.slice(0, 5) || ''} · ${staffName(x.assigned_worker_id)} · ${resName(x.resident_id)}`, task: x })),
    ...compList.filter(c => !overdueIds.has(c.task_id)).map((c, i) => ({ key: `c${i}`, tone: 'bad', icon: '!', title: c.task_title || c.title || t('compItem'), sub: `${t('compItem')}${c.due_date ? ` · ${c.due_date}` : ''}`, to: '/app/compliance' })),
    ...highRes.map(r => ({ key: r.resident_id, tone: 'warn', icon: '♥', title: r.full_name, sub: `${t('highAttentionRes')} · ${r.medical_conditions || r.resident_id}`, to: '/app/residents' })),
  ]

  // Staff on shift: today's tasks per person.
  const today = iso(new Date())
  const staff = STAFF.map(p => {
    const mine = all.filter(x => x.assigned_worker_id === p.id && (x.due_date === today || isOverdue(x)))
    const left = mine.filter(x => !isDone(x)).length
    const sh = (onNow.data || []).find(r => r.worker_id === p.id && r.shift === cur.k)
    return { ...p, total: mine.length, left, done: mine.length - left, late: mine.filter(isOverdue).length, sh }
  }).sort((a, b) => (b.sh ? 1 : 0) - (a.sh ? 1 : 0) || b.total - a.total)

  // Activity feed from today's tasks plus reports filed here.
  const feed = [
    ...all.filter(x => x.due_date === today && ((x.status || '').toLowerCase() !== 'pending' || isDone(x))).map(x => ({
      at: x.completed_at || x.updated_at || `${x.due_date}T${x.due_time || '00:00'}`, kind: 'task', icon: isDone(x) ? '✓' : '▶', tone: isDone(x) ? 'ok' : 'info',
      text: <><b>{staffName(x.assigned_worker_id)}</b> {isDone(x) ? t('actCompleted') : t('actStarted')} <b>{x.task_title || x.task_id}</b></> })),
    ...(incs.data || []).filter(x => (x.created_at || '').slice(0, 10) === today).map(x => ({
      at: x.created_at, kind: 'incident', icon: '△', tone: 'warn',
      text: <><b>{t('actIncident')}</b>: {x.category}{x.location ? ` · ${x.location}` : ''} · {resName(x.resident_id)}</> })),
    ...(clms.data || []).filter(x => (x.created_at || '').slice(0, 10) === today).map(x => ({
      at: x.created_at, kind: 'claim', icon: '₹', tone: 'info',
      text: <><b>{t('actClaim')}</b>: {x.claim_category} ₹{x.claim_amount} · {resName(x.resident_id)}</> })),
    ...(incs.data && clms.data ? [] : readLog().filter(e => (e.at || '').slice(0, 10) === today).map(e => ({
      at: e.at, kind: e.type === 'incident' ? 'incident' : 'claim', icon: e.type === 'incident' ? '△' : '₹', tone: e.type === 'incident' ? 'warn' : 'info',
      text: <><b>{e.type === 'incident' ? t('actIncident') : t('actClaim')}</b>: {e.title} · {resName(e.resident_id)}</> }))),
  ].filter(f => new Date(f.at) <= new Date()).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 12)

  const flash = m => { setToast(m); setTimeout(() => setToast(''), 3000) }
  const [filter, setFilter] = useState('all')
  const [drawer, setDrawer] = useState(null)
  const now = useClock()
  const hr = now.getHours()
  const shift = hr >= 6 && hr < 14 ? t('shiftMorning') : hr >= 14 && hr < 22 ? t('shiftEvening') : t('shiftNight')
  const feedShown = feed.filter(f => filter === 'all' || f.kind === filter)

  // Spotlight: who needs a check today (high risk first, then most open tasks).
  const spot = residents.map(r => ({ r, risk: riskOf(r, all), open: all.filter(x => x.resident_id === r.resident_id && !isDone(x)).length }))
    .sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.risk] ?? 3) - ({ high: 0, medium: 1, low: 2 }[b.risk] ?? 3) || b.open - a.open).slice(0, 3)
  const latestInc = (incs.data || []).slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 3)
  const latestClm = (clms.data || []).slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 3)

  // Handover: what the next shift must know, built from live data.
  const carry = openList.filter(x => x.due_date <= today)
  const incToday = (incs.data || []).filter(x => (x.created_at || '').slice(0, 10) === today)
  const handover = [
    carry.length ? `${carry.length} ${t('hoCarry')}${overdueList.length ? ` (${overdueList.length} ${t('hintOverdue')})` : ''}.` : t('hoNoCarry'),
    incToday.length ? `${incToday.length} ${t('hoInc')}: ${incToday.map(x => `${x.category} · ${resName(x.resident_id)}`).join('; ')}.` : t('hoNoInc'),
    highRes.length ? `${t('hoWatch')}: ${highRes.map(r => r.full_name).join(', ')}.` : '',
  ].filter(Boolean)

  const drawers = {
    overdue: { title: t('hintOverdue'), items: overdueList.map(x => ({ key: x.task_id, title: x.task_title || x.task_id, sub: `${x.due_date} ${x.due_time?.slice(0, 5) || ''} · ${staffName(x.assigned_worker_id)}`, task: x })) },
    open: { title: t('openTasksTile'), items: sortTasks(openList).map(x => ({ key: x.task_id, title: x.task_title || x.task_id, sub: `${x.due_date} · ${staffName(x.assigned_worker_id)} · ${resName(x.resident_id)}`, task: x })) },
    high: { title: t('highAttentionRes'), items: highRes.map(r => ({ key: r.resident_id, title: r.full_name, sub: r.medical_conditions || r.resident_id })) },
    inc: { title: t('incidentsLogged'), items: latestInc.concat((incs.data || []).filter(x => !latestInc.includes(x))).map(x => ({ key: x.incident_id, title: `${x.category} · ${resName(x.resident_id)}`, sub: `${x.incident_id} · ${(x.created_at || '').slice(0, 16).replace('T', ' ')}` })) },
  }
  const tileDrawer = ['high', 'open', 'inc', 'overdue']

  return (
    <div className="stack">
      <Toast msg={toast} />
      <div className="day-bar rise no-print-hide">
        <span>📅 <b>{now.toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</b></span>
        <span className="shift-chip">◐ {shift}</span>
        <span>🕒 <b>{now.toLocaleTimeString(lang === 'ta' ? 'ta-IN' : 'en-IN', { hour: '2-digit', minute: '2-digit' })}</b></span>
        <button className="btn btn-ghost btn-sm no-print" onClick={() => { clearData(); [tasks, comp, res, incs, clms, onNow].forEach(x => x.reload()) }}>↻ {t('refresh')}</button>
        <button className="btn btn-soft btn-sm no-print" onClick={() => window.print()}>🖨 {t('printToday')}</button>
      </div>
      <section className="hero-card rise">
        <Greeting name={user?.full_name?.split(' ')[0]} sub={t('homeAtGlance')} />
        <span className="live"><i />{t('liveNow')}</span>
        <div className="tiles">
          {tiles.map((c, i) => <Tile key={c.k} i={i} label={t(c.k)} value={c.v} to={c.to} tone={c.tone} icon={c.icon} loading={c.loading} hint={c.hint} onOpen={() => setDrawer(tileDrawer[i])} />)}
        </div>
        <div className="quick-bar no-print">
          <Link to="/app/incidents" className="qb red">△ {t('reportIncident')}</Link>
          <Link to="/app/tasks" className="qb">+ {t('addTask')}</Link>
          <Link to="/app/claims" className="qb">₹ {t('fileClaim')}</Link>
          <Link to="/app/residents" className="qb">⌂ {t('addResident')}</Link>
        </div>
      </section>

      <div className="dash-cols">
        <div className="dash-col">
          <section className="panel attn rise" style={{ '--i': 1 }}>
            <div className="panel-head"><h2>{t('needsAttention')} {attention.length > 0 && <span className="count-badge">{attention.length}</span>}</h2></div>
            {tasks.loading || comp.loading ? <Loading /> : tasks.error ? <ErrorBox error={tasks.error} onRetry={tasks.reload} /> : attention.length === 0 ? (
              <div className="calm"><span className="big-check">✓</span><p>{t('allCalm')}</p></div>
            ) : (
              <ul className="attn-list">
                {attention.slice(0, 7).map((a, i) => (
                  <li key={a.key} className={`attn-item tone-${a.tone} rise`} style={{ '--i': i }}>
                    <span className="attn-ic">{a.icon}</span>
                    <div className="attn-body"><b>{a.title}</b><small>{a.sub}</small></div>
                    {a.task ? <button className="btn btn-soft btn-sm no-print" onClick={() => setMoving(a.task)}>{t('reassign')}</button>
                      : <Link className="btn btn-ghost btn-sm no-print" to={a.to}>{t('view')} →</Link>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel rise" style={{ '--i': 3 }}>
            <div className="panel-head"><h2>{t('staffOnShift')}</h2><Link className="no-print" to="/app/tasks">{t('viewAll')} →</Link></div>
            {tasks.loading ? <Loading /> : (
              <ul className="staff-list">
                {staff.map(p => {
                  const pct = p.total ? Math.round((p.done / p.total) * 100) : 0
                  const tag = p.total === 0 ? ['info', t('noShiftTasks')] : p.left === 0 ? ['ok', t('free')] : p.left >= 3 || p.late ? ['warn', t('overloaded')] : null
                  return (
                    <li key={p.id} className="staff-row">
                      <span className="avatar">{initials(p.name)}</span>
                      <div className="staff-body">
                        <div className="staff-top"><b>{p.name}</b>{p.sh && <span className={`sh-chip sh-${p.sh.shift} sh-live`}>{t('onShift')} · {p.sh.ward}</span>}{tag && <Pill kind={tag[0]}>{tag[1]}</Pill>}</div>
                        <div className="staff-bar"><span style={{ width: `${pct}%` }} /></div>
                        <small>{p.left} {t('tasksLeft')} · {p.done}/{p.total}{p.late ? ` · ${p.late} ${t('overdueBy')}` : ''}</small>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section className="panel rise" style={{ '--i': 5 }}>
            <div className="panel-head"><h2>{t('spotlight')}</h2><Link className="no-print" to="/app/residents">{t('viewAll')} →</Link></div>
            {res.loading ? <Loading /> : spot.length === 0 ? <p className="empty">—</p> : (
              <div className="spot-grid">
                {spot.map(({ r, risk, open }) => (
                  <Link key={r.resident_id} to="/app/residents" className={`spot risk-${risk}`}>
                    <span className="avatar">{initials(r.full_name)}</span>
                    <b>{r.full_name}</b>
                    <small>{r.medical_conditions || r.resident_id}</small>
                    <em>{open} {t('tasksLeft')}</em>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <div className="grid-2 even">
            <section className="panel rise" style={{ '--i': 7 }}>
              <div className="panel-head"><h2>{t('taskProgress')}</h2></div>
              {tasks.loading ? <Loading /> : tasks.error ? null : <TaskRing tasks={all} />}
            </section>
            <section className="panel rise" style={{ '--i': 8 }}>
              <div className="panel-head"><h2>{t('tasksThisWeek')}</h2></div>
              {tasks.loading ? <Loading /> : tasks.error ? null : <WeekBars tasks={all} />}
              <p className="muted small chart-note">{t('chartHint')}</p>
            </section>
          </div>
        </div>

        <div className="dash-col">
          <section className="note-card rise" style={{ '--i': 2 }}>
            <div className="note-head">
              <span className="ai-badge">✦ AI</span>
              <div><b>{t('aiNoteCard')}</b><small>{t('aiSummary')}</small></div>
            </div>
            {!wantAi ? <button className="btn btn-soft" onClick={() => setWantAi(true)}>✦ {t('getAiSummary')}</button> : stats.loading ? <Loading /> : stats.error ? <ErrorBox error={stats.error} onRetry={stats.reload} /> : <p className={`note-text ${aiLang === 'ta' ? 'ta' : ''}`}>{summary || '—'}</p>}
            {wantAi && <div className="note-foot no-print">
              <button className="btn btn-soft btn-sm" onClick={() => setAiLang(aiLang === 'ta' ? 'en' : 'ta')} disabled={stats.loading}>{aiLang === 'ta' ? t('readInEnglish') : t('readInTamil')}</button>
              <button className="btn btn-ghost btn-sm" onClick={stats.reload} disabled={stats.loading}>↻ {t('refresh')}</button>
            </div>}
          </section>

          <section className="panel handover rise" style={{ '--i': 4 }}>
            <div className="panel-head"><h2>🤝 {t('handover')}</h2><small className="muted">{t('handoverFor')}</small></div>
            {tasks.loading ? <Loading /> : <ul className="ho-list">{handover.map((h, i) => <li key={i}>{h}</li>)}</ul>}
            <button className="btn btn-ghost btn-sm no-print" onClick={() => { navigator.clipboard?.writeText(handover.join('\n')); flash(t('copied')) }}>⧉ {t('copyNote')}</button>
          </section>

          <section className="panel rise" style={{ '--i': 6 }}>
            <div className="panel-head"><h2>{t('activity')}</h2></div>
            <div className="seg no-print">
              {['all', 'task', 'incident', 'claim'].map(k => <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{t(`f_${k}`)}</button>)}
            </div>
            {tasks.loading ? <Loading /> : feedShown.length === 0 ? <p className="empty">{t('activityEmpty')}</p> : (
              <ol className="feed">
                {feedShown.map((f, i) => (
                  <li key={i} className={`feed-item tone-${f.tone} rise`} style={{ '--i': i }}>
                    <span className="feed-ic">{f.icon}</span>
                    <div><p>{f.text}</p><small>{ago(f.at, lang)}</small></div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="panel rise" style={{ '--i': 8 }}>
            <div className="panel-head"><h2>{t('latestIncClm')}</h2></div>
            {incs.loading || clms.loading ? <Loading /> : (
              <ul className="mini-list">
                {latestInc.map(x => <li key={x.incident_id}><span className="feed-ic tone-warn">△</span><div><b>{x.category} · {resName(x.resident_id)}</b><small>{x.incident_id} · {ago(x.created_at, lang)}</small></div></li>)}
                {latestClm.map(x => <li key={x.claim_id}><span className="feed-ic">₹</span><div><b>{x.claim_category} ₹{x.claim_amount} · {resName(x.resident_id)}</b><small>{x.claim_id} · {ago(x.created_at, lang)}</small></div></li>)}
                {!latestInc.length && !latestClm.length && <li className="empty">—</li>}
              </ul>
            )}
          </section>
        </div>
      </div>

      {drawer && drawers[drawer] && (
        <Modal title={drawers[drawer].title} onClose={() => setDrawer(null)}>
          {drawers[drawer].items.length === 0 ? <p className="empty">{t('hintAllGood')}</p> : (
            <ul className="attn-list">
              {drawers[drawer].items.map(a => (
                <li key={a.key} className="attn-item">
                  <div className="attn-body"><b>{a.title}</b><small>{a.sub}</small></div>
                  {a.task && <button className="btn btn-soft btn-sm" onClick={() => { setDrawer(null); setMoving(a.task) }}>{t('reassign')}</button>}
                </li>
              ))}
            </ul>
          )}
          <Link className="btn btn-ghost btn-sm" to={`/app/${tiles[tileDrawer.indexOf(drawer)]?.to || 'tasks'}`}>{t('viewAll')} →</Link>
        </Modal>
      )}
      {moving && <Reassign task={moving} onClose={() => setMoving(null)} onDone={() => { setMoving(null); flash(t('reassigned')); tasks.reload() }} />}
    </div>
  )
}
