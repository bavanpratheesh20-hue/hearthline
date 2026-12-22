import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { appData } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useLang, locale } from '../lib/i18n'
import { leave } from '../lib/supa'
import { buildNotices, deviceNotify, deviceState, setDevice } from '../lib/notify'
import Icon from './Icon'

// The bell in the top bar. Everything in it comes from data the app has already loaded.
export default function Bell() {
  const { t, lang } = useLang()
  const { user, isAdmin } = useAuth()
  const nav = useNavigate()
  const key = `hearthline.seen.${user?.worker_id || user?.email}`
  const [d, setD] = useState(null)
  const [leaves, setLeaves] = useState([])
  const [alerts, setAlerts] = useState([])
  const [tick, setTick] = useState(0)
  const [open, setOpen] = useState(false)
  const [seen, setSeen] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) || [] } catch { return [] } })
  const [dev, setDev] = useState(deviceState)
  const box = useRef(null)

  useEffect(() => {
    const load = () => appData().then(x => setD({ ...x })).catch(() => {})
    const lv = () => leave.list().then(r => setLeaves(r || [])).catch(() => {})
    const al = e => setAlerts(e.detail)
    load(); lv()
    const id = setInterval(() => setTick(n => n + 1), 60000)
    window.addEventListener('hearthline:data', load); window.addEventListener('hearthline:leave', lv); window.addEventListener('hearthline:alerts', al)
    return () => { clearInterval(id); window.removeEventListener('hearthline:data', load); window.removeEventListener('hearthline:leave', lv); window.removeEventListener('hearthline:alerts', al) }
  }, [])
  useEffect(() => {
    if (!open) return
    const out = e => { if (!box.current?.contains(e.target)) setOpen(false) }
    const esc = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc) }
  }, [open])

  const list = useMemo(() => buildNotices({ d, leaves, alerts, user, isAdmin, t }), [d, leaves, alerts, user, isAdmin, t, tick])
  const fresh = list.filter(n => !seen.includes(n.id)).length
  useEffect(() => { list.filter(n => n.push && !seen.includes(n.id)).slice(0, 3).forEach(n => deviceNotify(n.id, `${n.kind}: ${n.title}`, n.sub)) }, [list])

  const mark = ids => { const next = [...new Set([...seen.filter(x => list.some(n => n.id === x)), ...ids])]; setSeen(next); localStorage.setItem(key, JSON.stringify(next)) }
  const go = n => { mark([n.id]); setOpen(false); if (n.alert) window.dispatchEvent(new CustomEvent('hearthline:openalert', { detail: n.alert })); else nav(n.to) }
  const when = v => { const x = new Date(v); return x.toDateString() === new Date().toDateString() ? x.toLocaleTimeString(locale(lang), { hour: '2-digit', minute: '2-digit' }) : x.toLocaleDateString(locale(lang), { day: 'numeric', month: 'short' }) }

  return (
    <div className="bell" ref={box}>
      <button className="bell-btn" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label={`${t('ntTitle')}${fresh ? ` (${fresh})` : ''}`}>
        <Icon k="bell" />{fresh > 0 && <i>{fresh > 9 ? '9+' : fresh}</i>}
      </button>
      {open && (
        <div className="bell-pop" role="dialog" aria-label={t('ntTitle')}>
          <div className="bell-head"><b>{t('ntTitle')}</b>{fresh > 0 && <button className="link-btn" onClick={() => mark(list.map(n => n.id))}>{t('ntReadAll')}</button>}</div>
          {list.length === 0 ? <p className="empty">{t('ntNone')}</p> : (
            <ul>{list.slice(0, 20).map(n => (
              <li key={n.id}><button className={`bell-item tone-${n.tone} ${seen.includes(n.id) ? 'seen' : ''}`} onClick={() => go(n)}>
                <span><small>{n.kind}</small><b>{n.title}</b>{n.sub && <em>{n.sub}</em>}</span><time>{when(n.at)}</time>
              </button></li>
            ))}</ul>
          )}
          {dev !== 'none' && (
            <div className="bell-dev"><div><b>{t('ntDevice')}</b><small>{dev === 'blocked' ? t('ntBlocked') : t('ntDeviceHint')}</small></div>
              {dev !== 'blocked' && <button className="btn btn-soft btn-sm" onClick={async () => setDev(await setDevice(dev !== 'on'))}>{t(dev === 'on' ? 'ntDeviceOff' : 'ntDeviceOn')}</button>}</div>
          )}
        </div>
      )}
    </div>
  )
}
