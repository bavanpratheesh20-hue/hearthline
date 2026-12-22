import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import EditRecord, { editedNote } from '../components/EditRecord'
import { AiResult, ErrorBox, Field, Loading, PageHead, Pill, Required, errText, today, fmtDate } from '../components/ui'
import { addLog } from '../lib/localLog'
import { claimStatus, getReview, saveReview, isMine } from '../lib/reviews'

const CATS = [['Medicine', 'medicine'], ['Doctor visit', 'doctor'], ['Hospital', 'hospital'], ['Equipment', 'equipment'], ['Transport', 'transport'], ['Other', 'otherCat']]

const catKey = v => CATS.find(c => c[0] === v)?.[1] || 'otherCat'
const STATUS = [['Pending', 'stPending', 'warn'], ['Returned', 'stReturned', 'bad'], ['Checked', 'stChecked', 'info'], ['Sent', 'stSent', 'ok']]
const rupee = n => `₹${Number(n || 0).toLocaleString('en-IN')}`

// Caregivers and admins file claims. Only the admin sees all claims and checks them before they go to the insurance company.
export default function Claims() {
  const { t } = useLang()
  const { isAdmin } = useAuth()
  const [tab, setTab] = useState(window.history.state?.usr?.list || isAdmin && !window.history.state?.usr?.open && !window.history.state?.usr?.resident_id ? 'list' : 'file')
  const list = tab === 'list'
  const listName = isAdmin ? t('allClaims') : t('myClaims')
  return (
    <div className="stack">
      <PageHead title={list ? listName : t('fileClaim')} sub={list ? (isAdmin ? t('allClaimsSub') : t('myClaimsSub')) : t('claimSub')} />
      <div className="tabs">
        <button className={tab === 'list' ? 'on' : ''} onClick={() => setTab('list')}>{listName}</button>
        <button className={tab === 'file' ? 'on' : ''} onClick={() => setTab('file')}>＋ {t('fileClaim')}</button>
      </div>
      {list ? <AllClaims /> : <ClaimForm />}
    </div>
  )
}

function ClaimForm() {
  const { t, lang } = useLang()
  const { user } = useAuth()
  const residents = useLoad(() => api.residents(), [])
  const blank = { resident_id: window.history.state?.usr?.resident_id || '', claim_date: today(), claim_category: 'Medicine', claim_amount: '', description: '', submitted_by: user?.full_name || '' }
  const [f, setF] = useState(blank)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [result, setResult] = useState(null)
  const [receipt, setReceipt] = useState(null)
  const set = k => e => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    const data = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, String(v).trim()]))
    if (data.description.length < 15) { setErr(t('minChars')); return }
    setBusy(true); setErr(''); setResult(null); setReceipt(null)
    try {
      const res = await api.claim(data, lang)
      const who = (residents.data || []).find(r => r.resident_id === data.resident_id)
      setReceipt({ text: `${who?.full_name || data.resident_id} · ${t(CATS.find(c => c[0] === data.claim_category)?.[1] || 'otherCat')} · ₹${data.claim_amount} · ${data.claim_date}` })
      addLog({ type: 'claim', resident_id: data.resident_id, date: data.claim_date, title: `${data.claim_category} ₹${data.claim_amount}` })
      setResult(res); setF(blank)
    } catch (ex) { setErr(errText(ex, t)) } finally { setBusy(false) }
  }

  return (
      <div className="split">
        <form className="panel form" onSubmit={submit}>
          <Required />
          <Field label={t('resident')} wide req>
            <select required value={f.resident_id} onChange={set('resident_id')}>
              <option value="">—</option>
              {(residents.data || []).map(r => <option key={r.resident_id} value={r.resident_id}>{r.full_name} ({r.resident_id})</option>)}
            </select>
          </Field>
          <Field label={t('claimDate')} req><input type="date" required max={today()} value={f.claim_date} onChange={set('claim_date')} /></Field>
          <Field label={t('claimCategory')} req><select required value={f.claim_category} onChange={set('claim_category')}>{CATS.map(([v, k]) => <option key={v} value={v}>{t(k)}</option>)}</select></Field>
          <Field label={t('amount')} wide req><span className="amt-field"><b>₹</b><input type="number" min="1" max="500000" step="0.01" required value={f.claim_amount} onChange={set('claim_amount')} /></span></Field>
          <Field label={t('description')} wide req><textarea rows="4" required minLength="15" value={f.description} onChange={set('description')} /></Field>
          {err && <div className="alert alert-bad wide">{err}</div>}
          <div className="form-actions wide"><button className="btn btn-primary btn-lg" disabled={busy}>{busy ? t('submitting') : t('submit')}</button></div>
        </form>
        <div>{busy ? <div className="ai-card ai-wait"><span className="spinner" />{t('submitting')}</div> : result ? <AiResult data={result} receipt={receipt} /> : <div className="ai-card ai-empty"><span className="ai-badge">✦ AI</span><p className="muted">{t('claimSub')}</p></div>}</div>
      </div>
  )
}

function AllClaims() {
  const { t } = useLang()
  const { user, isAdmin } = useAuth()
  const nav = useNavigate()
  const list = useLoad(() => Promise.all([api.claims(), api.residents()]), [])
  const [fst, setFst] = useState(isAdmin ? 'Pending' : '')
  const [, bump] = useState(0)
  const [editing, setEditing] = useState(null)
  const [all, residents] = list.data || [[], []]
  const rows = isAdmin ? all : all.filter(x => isMine(x, user))
  const name = id => residents.find(r => r.resident_id === id)?.full_name || id
  const status = claimStatus
  const sorted = useMemo(() => [...rows].sort((a, b) => String(b.created_at || b.claim_date).localeCompare(String(a.created_at || a.claim_date))), [rows])
  const shown = sorted.filter(x => !fst || status(x) === fst)
  const sum = s => rows.filter(x => status(x) === s).reduce((a, x) => a + Number(x.claim_amount || 0), 0)
  const [err, setErr] = useState(null)
  const [saving, setSaving] = useState('')
  const mark = async (x, s) => { if (saving) return; setErr(null); setSaving(x.claim_id); try { await saveReview('claim', x.claim_id, s, user?.full_name, '', x); bump(n => n + 1) } catch (e) { setErr(e) } finally { setSaving('') } }

  if (list.loading) return <Loading />
  if (list.error) return <ErrorBox error={list.error} onRetry={list.reload} />
  return (
    <>
      <ErrorBox error={err} />
      <div className="mini-stats">
        {STATUS.map(([s, k, kind]) => (
          <button key={s} className={`mini-stat ${kind} ${fst === s ? 'on' : ''}`} onClick={() => setFst(fst === s ? '' : s)}>
            <b>{rows.filter(x => status(x) === s).length}</b><small>{t(k)} · {rupee(sum(s))}</small>
          </button>
        ))}
        <button className={`mini-stat ${fst === '' ? 'on' : ''}`} onClick={() => setFst('')}><b>{rows.length}</b><small>{t('tf_all')}</small></button>
      </div>
      {shown.length === 0 ? <p className="panel empty">{t('noMatchList')}</p> : (
                <ul className="rec-list">{editing && <EditRecord kind="claim" rec={editing} onClose={() => setEditing(null)} onSaved={list.reload} />}
          {shown.map((x, i) => {
            const st = status(x), S = STATUS.find(s => s[0] === st), rv = getReview(x.claim_id, x)
            return (
              <li key={x.claim_id || i} className="rec panel rise" style={{ '--i': Math.min(i, 10) }}>
                <div className="rec-amt">{rupee(x.claim_amount)}</div>
                <div className="rec-main">
                  <div className="rec-top"><Link to={`/app/claims/${x.claim_id}`} className="rid">{x.claim_id}</Link><Link to={`/app/claims/${x.claim_id}`}><b>{t(catKey(x.claim_category))}</b></Link><Pill kind={S[2]}>{t(S[1])}</Pill>{st === 'Returned' && rv?.reason && <small className="muted">{rv.reason}</small>}</div>
                  <p>{x.description}</p>
                  <small className="muted"><Link to={`/app/residents/${x.resident_id}`}>{name(x.resident_id)}</Link> · {fmtDate(x.claim_date)}{x.submitted_by ? ` · ${t('submittedBy')}: ${x.submitted_by}` : ''}{rv && st !== 'Pending' ? ` · ${t(S[1])} ${t('byWord')} ${rv.by}` : ''}</small>
                </div>
                <div className="rec-acts">
                  <Link className="btn btn-ghost btn-sm" to={`/app/claims/${x.claim_id}`}>{t('viewDetails')} →</Link>
                  {isAdmin && <button className="btn btn-ghost btn-sm" onClick={() => setEditing(x)}>Edit</button>}{editedNote(x) && <small className="muted">{editedNote(x)}</small>}
                  {isAdmin && (st === 'Pending' ? <>
                    <button className="btn btn-ok btn-sm" disabled={!!saving} onClick={() => mark(x, 'Checked')}>✓ {t('markChecked')}</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => nav(`/app/claims/${x.claim_id}`, { state: { reject: true } })}>{t('sendBack')}</button>
                  </> : <>
                    {st === 'Checked' && <button className="btn btn-primary btn-sm" disabled={!!saving} onClick={() => mark(x, 'Sent')}>{t('markSent')}</button>}
                    <button className="btn btn-ghost btn-sm" disabled={!!saving} onClick={() => mark(x, st === 'Sent' ? 'Checked' : 'Pending')}>↺ {t(st === 'Returned' ? 'checkAgain' : 'undoDecision')}</button>
                  </>)}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
