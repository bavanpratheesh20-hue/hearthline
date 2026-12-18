import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Logo from '../components/Logo'
import LangToggle from '../components/LangToggle'
import { useLang } from '../lib/i18n'
import { useAuth } from '../lib/auth'
import { useCountUp } from '../lib/useCountUp'

const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const small = () => window.matchMedia?.('(max-width: 820px)').matches

// Adds "in" to an element once it scrolls into view.
function useReveal() {
  const ref = useRef(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!('IntersectionObserver' in window)) { setOn(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return [ref, on]
}
function Reveal({ as: Tag = 'div', className = '', style, children }) {
  const [ref, on] = useReveal()
  return <Tag ref={ref} className={`rv ${on ? 'in' : ''} ${className}`} style={style}>{children}</Tag>
}

// The logo house drawn as one line, with a heartbeat running out of it.
function HeartbeatLogo() {
  return (
    <svg className="hb-logo" viewBox="0 0 600 120" aria-hidden="true">
      <defs>
        <linearGradient id="hbg" x1="0" x2="1"><stop offset="0" stopColor="#7FD0E0" stopOpacity="0" /><stop offset=".15" stopColor="#7FD0E0" /><stop offset="1" stopColor="#3B8C9F" stopOpacity=".2" /></linearGradient>
      </defs>
      <path className="hb-draw" d="M0 100H40V58L76 26L112 58V100H170L190 100L202 70L216 118L232 40L246 100H300L316 100L326 84L338 100H600" fill="none" stroke="url(#hbg)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path className="hb-heart" d="M76 92c-9-6-14-10.6-14-16a7 7 0 0 1 14-2.2a7 7 0 0 1 14 2.2c0 5.4-5 10-14 16z" fill="#7FD0E0" />
      <circle className="hb-dot" r="5" fill="#fff"><animateMotion dur="3.2s" repeatCount="indefinite" path="M170 100L190 100L202 70L216 118L232 40L246 100H300L316 100L326 84L338 100H600" /></circle>
    </svg>
  )
}

function Embers() {
  const n = typeof window !== 'undefined' && small() ? 8 : 22
  return <div className="embers" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} style={{ '--i': i, '--x': `${(i * 37) % 100}%`, '--d': `${9 + (i % 7) * 2}s` }} />)}</div>
}

// Laptop and phone that turn gently toward the mouse.
function Devices() {
  const { t } = useLang()
  const ref = useRef(null)
  function move(e) {
    if (still() || small()) return
    const r = ref.current.getBoundingClientRect()
    ref.current.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - 0.5) * -10}deg`)
    ref.current.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`)
  }
  return (
    <div className="devices" ref={ref} onMouseMove={move} onMouseLeave={() => { ref.current.style.setProperty('--rx', '6deg'); ref.current.style.setProperty('--ry', '-12deg') }} aria-hidden="true">
      <div className="laptop">
        <div className="lp-screen">
          <div className="lp-side"><Logo light size={14} /><b className="on">{t('dashboard')}</b><b>{t('residents')}</b><b>{t('tasks')}</b><b>{t('incidents')}</b></div>
          <div className="lp-main">
            <div className="lp-hello"><small>{t('goodMorning')}, Admin</small>
              <div className="lp-tiles"><span><small>{t('totalResidents')}</small><b>42</b></span><span><small>{t('openTasksTile')}</small><b>17</b></span><span><small>{t('incidentsLogged')}</small><b>3</b></span><span className="red"><small>{t('alerts')}</small><b>1</b></span></div>
            </div>
            <div className="lp-row"><div className="lp-ring"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" /><circle cx="20" cy="20" r="15" className="fg" /></svg><b>72%</b></div>
              <div className="lp-note"><span className="ai-badge">✦ AI</span> {t('pSummary')}</div></div>
          </div>
        </div>
        <div className="lp-base" />
      </div>
      <div className="phone">
        <div className="ph-notch" />
        <small className="ph-kick">{t('myShift')}</small>
        <div className="ph-bar"><span /></div>
        <div className="ph-item done"><i>✓</i>{t('pInsulin')}</div>
        <div className="ph-item"><i />{t('pBp')}</div>
        <div className="ph-item"><i />{t('pWalk')}</div>
        <div className="ph-sos">SOS</div>
      </div>
    </div>
  )
}

const FEATS = [
  ['f1t', 'f1d', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c.8-4 3.6-6 7-6s6.2 2 7 6M16 3.5a4 4 0 0 1 0 7.5'],
  ['f2t', 'f2d', 'M5 4h14v17H5zM9 11l2 2 4-4M9 17h6'],
  ['f3t', 'f3d', 'M12 3l1.8 4.6L18.5 9l-4.7 1.6L12 15l-1.8-4.4L5.5 9l4.7-1.4z'],
  ['f4t', 'f4d', 'M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6zM12 8v5M12 16.5v.5'],
  ['f5t', 'f5d', 'M4 20V10M10 20V4M16 20v-7M21 20H3'],
]

function DayPhone({ step }) {
  const { t } = useLang()
  if (step === 1) return (
    <div className="mini-phone"><small>7:00</small><div className="ph-item done pop"><i>✓</i>{t('pInsulin')}</div><div className="ph-item"><i />{t('pBp')}</div><div className="ph-item"><i />{t('pWalk')}</div></div>
  )
  if (step === 2) return (
    <div className="mini-phone"><small>14:00</small><div className="ph-card red">△ {t('pFall')}</div>
      <div className="ph-ai"><span className="ai-badge">✦ AI</span><p>{t('pAiMissing')}</p><p>{t('pAiNext')}</p></div></div>
  )
  return (
    <div className="mini-phone"><small>21:00</small><div className="ph-done">♥</div><b className="ph-done-t">{t('pAllDone')}</b><div className="ph-ai"><span className="ai-badge">✦ AI</span><p>{t('pSummary')}</p></div></div>
  )
}

function Count({ to, label, suffix = '' }) {
  const [ref, on] = useReveal()
  const n = useCountUp(on ? to : 0, 1400)
  return <div ref={ref} className="num"><b>{n}{suffix}</b><span>{label}</span></div>
}

const DEMO = {
  en: { h: 'Good morning, Anita', a: 'Give insulin to Lakshmi', b: 'Report an incident', c: 'AI: Doctor review within 24 hours' },
  ta: { h: 'காலை வணக்கம், அனிதா', a: 'லக்ஷ்மிக்கு இன்சுலின்', b: 'சம்பவத்தைப் பதிவு செய்', c: 'AI: 24 மணிக்குள் மருத்துவர் ஆய்வு' },
}
function TamilDemo() {
  const [l, setL] = useState('en')
  useEffect(() => { if (still()) return; const id = setInterval(() => setL(x => (x === 'en' ? 'ta' : 'en')), 2600); return () => clearInterval(id) }, [])
  const d = DEMO[l]
  return (
    <div className="tdemo">
      <div className="tdemo-sw"><button className={l === 'en' ? 'on' : ''} onClick={() => setL('en')}>EN</button><button className={l === 'ta' ? 'on ta' : 'ta'} onClick={() => setL('ta')}>தமிழ்</button></div>
      <div className={`tdemo-card ${l === 'ta' ? 'ta' : ''}`} key={l}>
        <b>{d.h}</b><div className="ph-item"><i />{d.a}</div><div className="tdemo-btn">△ {d.b}</div><p>{d.c}</p>
      </div>
    </div>
  )
}

export default function Landing() {
  const { t } = useLang()
  const { user } = useAuth()
  const loginTo = user ? '/app/dashboard' : '/login'
  const story = useRef(null)
  const [scrolled, setScrolled] = useState(false)

  // The heartbeat line down the page fills as you scroll through the story.
  useEffect(() => {
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        setScrolled(window.scrollY > 20)
        const el = story.current
        if (!el) return
        const r = el.getBoundingClientRect()
        const p = Math.min(1, Math.max(0, (window.innerHeight * 0.6 - r.top) / r.height))
        el.style.setProperty('--p', p.toFixed(3))
      })
    }
    on(); window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf) }
  }, [])

  const words = `${t('lpHeadA')} ${t('lpHeadB')}`.split(' ')
  const splitAt = t('lpHeadA').split(' ').length
  return (
    <div className="lp">
      <header className={`lp-head ${scrolled ? 'solid' : ''}`}><div className="w">
        <Link to="/"><Logo light /></Link>
        <nav className="l-nav"><a href="#features">{t('features')}</a><a href="#day">{t('dayKick')}</a></nav>
        <LangToggle dark />
        <Link className="btn btn-primary" to={loginTo}>{t('staffLogin')} →</Link>
      </div></header>

      <section className="lp-hero">
        <div className="aurora" aria-hidden="true"><i /><i /><i /></div>
        <Embers />
        <div className="w lp-hero-grid">
          <div className="lp-copy">
            <HeartbeatLogo />
            <h1>{words.map((w, i) => <span key={i} className={`word ${i >= splitAt ? 'em' : ''}`} style={{ '--i': i }}>{w} </span>)}</h1>
            <p className="sub fade" style={{ '--i': words.length }}>{t('lpSub')}</p>
            <div className="cta fade" style={{ '--i': words.length + 1 }}>
              <Link className="btn btn-primary btn-lg glow" to={loginTo}>{t('getStarted')} →</Link>
              <a className="btn btn-outline-light btn-lg" href="#day">{t('seeDay')}</a>
            </div>
            <div className="trust fade" style={{ '--i': words.length + 2 }}><span><i />{t('trust1')}</span><span><i />{t('trust2')}</span><span><i />{t('trust3')}</span></div>
          </div>
          <Devices />
        </div>
        <a href="#features" className="scroll-cue" aria-label={t('features')}><span /></a>
      </section>

      <div className="story" ref={story}>
        <svg className="story-line" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 40 1000">
          <path d="M20 0V180L12 200L28 230L20 250V520L12 540L28 570L20 590V1000" pathLength="1" className="sl-bg" />
          <path d="M20 0V180L12 200L28 230L20 250V520L12 540L28 570L20 590V1000" pathLength="1" className="sl-fg" />
        </svg>

        <section className="lp-sec" id="features"><div className="w">
          <Reveal><span className="kicker">{t('lpFeatKick')}</span><h2>{t('lpFeatTitle')}</h2><p className="lead">{t('featLead')}</p></Reveal>
          <div className="fgrid">
            {FEATS.map(([h, d, ic], i) => (
              <Reveal key={h} className="fcard" style={{ '--i': i }}>
                <div className="ficon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={ic} pathLength="1" /></svg></div>
                <h3>{t(h)}</h3><p>{t(d)}</p>
              </Reveal>
            ))}
          </div>
        </div></section>

        <section className="lp-sec day" id="day"><div className="w">
          <Reveal><span className="kicker">{t('dayKick')}</span><h2>{t('dayTitle')}</h2></Reveal>
          <ol className="day-list">
            {[1, 2, 3].map(n => (
              <Reveal as="li" key={n} className={`day-step ${n === 2 ? 'flip' : ''}`}>
                <div className="day-text"><span className="day-num">{n}</span><h3>{t(`d${n}t`)}</h3><p>{t(`d${n}d`)}</p></div>
                <DayPhone step={n} />
              </Reveal>
            ))}
          </ol>
        </div></section>

        <section className="lp-sec"><div className="w">
          <Reveal><span className="kicker">{t('numKick')}</span></Reveal>
          <div className="nums">
            <Count to={128} label={t('n1')} />
            <Count to={1} label={t('n2')} />
            <Count to={2} label={t('n3')} />
            <Count to={1} label={t('n4')} />
          </div>
        </div></section>

        <section className="lp-sec"><div className="w tamil-grid">
          <Reveal><span className="kicker">{t('tamilKick')}</span><h2>{t('tamilTitle')}</h2><p className="lead">{t('tamilSub')}</p></Reveal>
          <Reveal><TamilDemo /></Reveal>
        </div></section>
      </div>

      <section className="lp-end">
        <div className="aurora" aria-hidden="true"><i /><i /><i /></div>
        <Reveal className="w end-inner">
          <svg className="end-line" viewBox="0 0 600 70" aria-hidden="true"><path d="M0 50H200L214 50L224 26L236 66L248 14L260 50H280V30L300 12L320 30V50H600" fill="none" stroke="#7FD0E0" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" pathLength="1" /><path d="M300 46c-5-3.4-8-6-8-9a4 4 0 0 1 8-1.3a4 4 0 0 1 8 1.3c0 3-3 5.6-8 9z" fill="#7FD0E0" className="end-heart" /></svg>
          <h2>{t('endTitle')}</h2><p>{t('endSub')}</p>
          <Link className="btn btn-primary btn-lg glow" to={loginTo}>{t('getStarted')} →</Link>
        </Reveal>
      </section>

      <footer className="l-foot"><div className="w"><span><b>Hearthline</b> · {t('footer')}</span><span>{t('lpHeadA')} {t('lpHeadB')}</span></div></footer>
    </div>
  )
}
