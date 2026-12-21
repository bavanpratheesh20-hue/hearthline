import { printDoc, header, table, kpis, footer, esc } from '../lib/printDoc'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang, locale } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { TaskRing, WeekBars, IncidentDonut } from '../components/Charts'
import { incidentPatterns, patternText } from '../lib/pattern'
import { useCountUp } from '../lib/useCountUp'
import { loadTasks, isDone, isOverdue, sortTasks, staffName } from '../lib/tasks'
import { ErrorBox, Loading, Modal, Pill, Toast, fmtDate } from '../components/ui'
import { Reassign } from './Tasks'
import { STAFF } from '../lib/config'
import { riskOf, initials } from '../lib/risk'
import { readLog } from '../lib/localLog'
import MyShift from './MyShift'
import Greeting from '../components/Greeting'
import { currentShift, SHIFTS } from './Shifts'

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
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' })
  if (Math.abs(m) < 60) return rtf.format(-m, 'minute')
  if (Math.abs(m) < 1440) return rtf.format(-Math.round(m / 60), 'hour')
  return rtf.format(-Math.round(m / 1440), 'day')
}

function AdminHome() {
  const { user } = useAuth()
  const { t, lang } = useLang()
  const go = useNavigate()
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
  const openList = all.filter(x => !isDone(x) && (x.status || '').toLowerCase() !== 'cancelled')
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
      hint: compList.length ? `${compList.length} ${t('hintCompliance')}` : overdueList.length ? `${overdueList.length} ${t('hintOverdue')}` : t('hintAllGood') },
  ]
  const summary = stats.data && typeof stats.data === 'object' ? stats.data.ai_summary : typeof stats.data === 'string' ? stats.data : ''

  // One list for everything that needs a person now.
  const overdueIds = new Set(overdueList.map(x => x.task_id))
  const attention = [
    ...overdueList.map(x => { const off = (onNow.data || []).length > 0 && x.assigned_worker_id && !(onNow.data || []).some(r => r.worker_id === x.assigned_worker_id && r.shift === cur.k); return ({ key: x.task_id, tone: off ? 'warn' : 'bad', icon: off ? '🔁' : '⏰', title: x.task_title || x.task_id, sub: `${off ? `${t('needsCover')} (${staffName(x.assigned_worker_id)} ${t('notOnShift')})` : t('overdueCap')} · ${fmtDate(x.due_date)} ${x.due_time?.slice(0, 5) || ''} · ${staffName(x.assigned_worker_id)} · ${resName(x.resident_id)}`, task: x }) }),
    ...compList.filter(c => !overdueIds.has(c.task_id)).map((c, i) => ({ key: `c${i}`, tone: 'bad', icon: '!', title: c.task_title || c.title || t('compItem'), sub: `${t('compItem')}${c.due_date ? ` · ${fmtDate(c.due_date)}` : ''}`, to: '/app/compliance' })),
    ...incidentPatterns(incs.data).map(p => ({ key: `p${p.resident_id}`, tone: 'bad', icon: '⚠', title: resName(p.resident_id), sub: patternText(p, lang), to: `/app/residents/${p.resident_id}` })),
    ...highRes.map(r => ({ key: r.resident_id, tone: 'warn', icon: '♥', title: r.full_name, sub: `${t('highAttentionRes')} · ${r.medical_conditions || r.resident_id}`, to: `/app/residents/${r.resident_id}` })),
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

  const cancelTask = async x => { if (!window.confirm(`${t('cancelTask')}: ${x.task_title || x.task_id}?`)) return; try { await api.editTask(x.task_id, { status: 'Cancelled' }); flash(t('taskCancelled')); tasks.reload(); comp.reload() } catch (e) { flash(e?.message || String(e)) } }
  const flash = m => { setToast(m); setTimeout(() => setToast(''), 3000) }
  const [filter, setFilter] = useState('all')
  const [drawer, setDrawer] = useState(null)
  const now = useClock()
  const shift = t('sh' + currentShift(now).k)
  const feedShown = feed.filter(f => filter === 'all' || f.kind === filter)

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
    overdue: { title: t('hintOverdue'), items: overdueList.map(x => ({ key: x.task_id, title: x.task_title || x.task_id, sub: `${fmtDate(x.due_date)} ${x.due_time?.slice(0, 5) || ''} · ${staffName(x.assigned_worker_id)}`, task: x })) },
    open: { title: t('openTasksTile'), items: sortTasks(openList).map(x => ({ key: x.task_id, title: x.task_title || x.task_id, sub: `${fmtDate(x.due_date)} · ${staffName(x.assigned_worker_id)} · ${resName(x.resident_id)}`, task: x })) },
    high: { title: t('highAttentionRes'), items: highRes.map(r => ({ key: r.resident_id, title: r.full_name, sub: r.medical_conditions || r.resident_id })) },
    inc: { title: t('incidentsLogged'), items: latestInc.concat((incs.data || []).filter(x => !latestInc.includes(x))).map(x => ({ key: x.incident_id, title: `${x.category} · ${resName(x.resident_id)}`, sub: `${x.incident_id} · ${(x.created_at || '').slice(0, 16).replace('T', ' ')}` })) },
  }
  const tileDrawer = ['high', 'open', 'inc', 'overdue']
  const todays = all.filter(x => x.due_date === today)
  const printSummary = () => printDoc(t('printToday'), `<div class="doc">${header(t('printToday'), `${esc(new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}<br>${esc(shift)} · ${esc(user?.full_name || '')}`)}
${kpis([[residents.length, t('totalResidents')], [`${todays.filter(isDone).length}/${todays.length}`, t('todaysTasks')], [overdueList.length, t('overdueCap'), overdueList.length > 0], [incToday.length, t('incidentsLogged')]])}
<h2>${esc(t('hoTitle'))}</h2><ul>${handover.map(h => `<li>${esc(h)}</li>`).join('')}</ul>
<h2>${esc(t('overdueCap'))}</h2>${table([t('pTask'), t('dueDate'), t('pAssigned'), t('resident')], overdueList.map(x => [esc(x.task_title || x.task_id), esc(`${fmtDate(x.due_date)} ${x.due_time?.slice(0, 5) || ''}`), esc(staffName(x.assigned_worker_id)), esc(resName(x.resident_id))]), '✓')}
<h2>${esc(t('todaysTasks'))}</h2>${table([t('pTask'), t('dueTime'), t('pAssigned'), t('resident'), 'Status'], sortTasks(todays).map(x => [esc(x.task_title || x.task_id), esc(x.due_time?.slice(0, 5) || ''), esc(staffName(x.assigned_worker_id)), esc(resName(x.resident_id)), isDone(x) ? '<span class="tag ok">Done</span>' : isOverdue(x) ? '<span class="tag">Overdue</span>' : '<span class="tag warn">Open</span>']), '—')}
<h2>${esc(t('staffOnShift'))}</h2>${table(['Staff', 'Shift', t('doneLabel'), t('openLabel')], staff.filter(p => p.sh || p.total).map(p => [esc(p.name), esc(p.sh ? `${p.sh.shift} · ${p.sh.ward || ''}` : '—'), p.done, p.left]), '—')}
<h2>${esc(t('incidentsLogged'))}</h2>${table([t('category'), t('resident'), t('location')], incToday.map(x => [esc(x.category), esc(resName(x.resident_id)), esc(x.location || '')]), '—')}
${highRes.length ? `<h2>${esc(t('highAttentionRes'))}</h2>${table([t('resident'), t('medicalConditions')], highRes.map(r => [esc(r.full_name), esc(r.medical_conditions || '')]), '—')}` : ''}
<div class="sign"><div>Outgoing shift lead</div><div>Incoming shift lead</div></div>${footer()}</div>`)

  return (
    <div className="stack">
      <Toast msg={toast} />
      <div className="day-bar rise no-print-hide">
        <span className="shift-chip">{shift} · {SHIFTS.find(x => x.k === currentShift(now).k)?.time}</span>
        <span><b>{now.toLocaleTimeString(locale(lang), { hour: '2-digit', minute: '2-digit' })}</b></span>
        <button className="btn btn-soft btn-sm no-print" onClick={printSummary}>{t('printToday')}</button>
      </div>
      <section className="hero-card rise">
        <Greeting name={user?.full_name?.split(' ')[0]} sub={t('homeAtGlance')} />
        <div className="tiles">
          {tiles.map((c, i) => <Tile key={c.k} i={i} label={t(c.k)} value={c.v} to={c.to} tone={c.tone} icon={c.icon} loading={c.loading} hint={c.hint} onOpen={() => (i === 0 ? go('/app/residents') : setDrawer(tileDrawer[i]))} />)}
        </div>
        <div className="quick-bar no-print">
          <Link to="/app/incidents" state={{ open: true }} className="qb red">△ {t('reportIncident')}</Link>
          <Link to="/app/tasks" state={{ open: true }} className="qb">+ {t('addTask')}</Link>
          <Link to="/app/claims" state={{ open: true }} className="qb">₹ {t('fileClaim')}</Link>
          <Link to="/app/residents" state={{ open: true }} className="qb">⌂ {t('addResident')}</Link>
        </div>
      </section>

      <section className="dash-charts rise">
        <div className="panel"><h3>{t('todaysTasks')}</h3><TaskRing tasks={all.filter(x => x.due_date === today)} /></div>
        <div className="panel"><h3>{t('tasksThisWeek')}</h3><WeekBars tasks={all} /></div>
        <div className="panel"><h3>{t('incidentsByType')}</h3><IncidentDonut incidents={incs.data} /></div>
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
                    {a.task ? <span className="row-btns"><button className="btn btn-soft btn-sm no-print" onClick={() => setMoving(a.task)}>{t('reassign')}</button><button className="btn btn-ghost btn-sm no-print" onClick={() => cancelTask(a.task)}>{t('cancelTask')}</button></span>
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
        </div>

        <div className="dash-col">
          <section className="note-card rise" style={{ '--i': 2 }}>
            <div className="note-head">
              <span className="ai-badge">✦ AI</span>
              <div><b>{t('aiNoteCard')}</b><small>{t('aiSummary')}</small></div>
            </div>
            {!wantAi ? <button className="btn btn-soft" onClick={() => setWantAi(true)}>✦ {t('getAiSummary')}</button> : stats.loading ? <Loading /> : stats.error ? <ErrorBox error={stats.error} onRetry={stats.reload} /> : <p className={`note-text ${aiLang === 'en' ? '' : aiLang}`}>{summary || '—'}</p>}
            {wantAi && <div className="note-foot no-print">
              {['en', 'ta', 'hi'].filter(k => k !== aiLang).map(k => <button key={k} className="btn btn-soft btn-sm" onClick={() => setAiLang(k)} disabled={stats.loading}>{t({ en: 'readInEnglish', ta: 'readInTamil', hi: 'readInHindi' }[k])}</button>)}
              <button className="btn btn-ghost btn-sm" onClick={stats.reload} disabled={stats.loading}>↻ {t('refresh')}</button>
            </div>}
          </section>

          <section className="panel handover rise" style={{ '--i': 4 }}>
            <div className="panel-head"><h2>{t('handover')}</h2><small className="muted">{t('handoverFor')}</small></div>
            {tasks.loading ? <Loading /> : <ul className="ho-list">{handover.map((h, i) => <li key={i}>{h}</li>)}</ul>}
            <button className="btn btn-ghost btn-sm no-print" onClick={() => { (navigator.clipboard ? navigator.clipboard.writeText(handover.join('\n')) : Promise.reject()).then(() => flash(t('copied')), () => {}) }}>{t('copyNote')}</button>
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
