import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Logo from '../components/Logo'
import LangToggle from '../components/LangToggle'
import { useLang, LANGS } from '../lib/i18n'
import { useAuth } from '../lib/auth'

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

const SCEN = {
  fall: { icon: '⬇', who: 'Lakshmi Raman · RES-101', cat: { en: 'Fall', ta: 'விழுதல்', hi: 'गिरना' },
    text: { en: 'Found on the floor next to her bed at 6 AM. Says her hip hurts.', ta: 'காலை 6 மணிக்கு படுக்கை அருகே தரையில் இருந்தார். இடுப்பு வலிக்கிறது என்கிறார்.', hi: 'सुबह 6 बजे बिस्तर के पास फ़र्श पर मिलीं। कहती हैं कूल्हे में दर्द है।' },
    sev: 'high', missing: { en: ['Who found her', 'Was a doctor called?'], ta: ['யார் கண்டது', 'மருத்துவர் அழைக்கப்பட்டாரா?'], hi: ['किसने देखा', 'क्या डॉक्टर को बुलाया गया?'] },
    next: { en: ['Doctor review within 2 hours', 'Hip X-ray', 'Night fall-watch for 7 days'], ta: ['2 மணிக்குள் மருத்துவர் ஆய்வு', 'இடுப்பு எக்ஸ்-ரே', '7 நாள் இரவுக் கண்காணிப்பு'], hi: ['2 घंटे में डॉक्टर जाँच', 'कूल्हे का एक्स-रे', '7 दिन रात में गिरने की निगरानी'] } },
  med: { icon: '✚', who: 'Rajan Pillai · RES-102', cat: { en: 'Medication', ta: 'மருந்து', hi: 'दवा' },
    text: { en: 'Evening BP tablet was not given. Noticed at 10 PM.', ta: 'மாலை இரத்த அழுத்த மாத்திரை கொடுக்கப்படவில்லை. இரவு 10 மணிக்குக் கவனிக்கப்பட்டது.', hi: 'शाम की BP की गोली नहीं दी गई। रात 10 बजे पता चला।' },
    sev: 'med', missing: { en: ['Current BP reading'], ta: ['தற்போதைய இரத்த அழுத்த அளவு'], hi: ['अभी का BP'] },
    next: { en: ['Check BP now', 'Ask doctor before giving late dose', 'Add a 7 PM medicine reminder'], ta: ['இப்போது இரத்த அழுத்தம் பார்க்கவும்', 'தாமத மருந்துக்கு முன் மருத்துவரிடம் கேட்கவும்', 'மாலை 7 மணி நினைவூட்டல் சேர்க்கவும்'], hi: ['अभी BP जाँचें', 'देर की खुराक से पहले डॉक्टर से पूछें', 'शाम 7 बजे दवा रिमाइंडर जोड़ें'] } },
  mood: { icon: '☁', who: 'Meena Sundaram · RES-103', cat: { en: 'Behaviour', ta: 'நடத்தை', hi: 'व्यवहार' },
    text: { en: 'Refused lunch and seemed upset after a phone call from family.', ta: 'குடும்பத்தினரின் தொலைபேசி அழைப்புக்குப் பின் மதிய உணவை மறுத்து வருத்தமாக இருந்தார்.', hi: 'परिवार के फ़ोन के बाद दोपहर का खाना नहीं खाया और उदास लगीं।' },
    sev: 'low', missing: { en: ['Did she eat later?'], ta: ['பின்னர் சாப்பிட்டாரா?'], hi: ['क्या बाद में खाया?'] },
    next: { en: ['Offer a snack and a chat at 4 PM', 'Note mood at dinner', 'Tell the family contact'], ta: ['மாலை 4 மணிக்கு சிற்றுண்டியும் பேச்சும்', 'இரவு உணவில் மனநிலையைக் குறிக்கவும்', 'குடும்பத் தொடர்புக்குத் தெரிவிக்கவும்'], hi: ['शाम 4 बजे नाश्ता और बातचीत', 'रात के खाने पर मूड नोट करें', 'परिवार को बताएँ'] } },
}
const SEV = { high: ['bad', { en: 'High priority', ta: 'அதிக முன்னுரிமை', hi: 'उच्च प्राथमिकता' }], med: ['warn', { en: 'Medium priority', ta: 'நடுத்தர முன்னுரிமை', hi: 'मध्यम प्राथमिकता' }], low: ['ok', { en: 'Low priority', ta: 'குறைந்த முன்னுரிமை', hi: 'कम प्राथमिकता' }] }

function useTyped(text, run, speed = 28, nonce = 0) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!run) { setN(0); return }
    if (still()) { setN(text.length); return }
    setN(0)
    const id = setInterval(() => setN(x => { if (x >= text.length) { clearInterval(id); return x } return x + 1 }), speed)
    return () => clearInterval(id)
  }, [text, run, speed, nonce])
  return text.slice(0, n)
}

// A live, self-playing incident report: the form fills itself, then the AI replies.
function AiDemo() {
  const { t } = useLang()
  const [ref, seen] = useReveal()
  const [key, setKey] = useState('fall')
  const [lang, setLang] = useState('en')
  const [stage, setStage] = useState(0) // 0 typing, 1 reviewing, 2 result
  const [runId, setRunId] = useState(0)
  const sc = SCEN[key]
  const typed = useTyped(sc.text.en, seen, 26, runId)
  const doneTyping = seen && typed.length === sc.text.en.length
  useEffect(() => { setStage(0) }, [key, runId])
  useEffect(() => {
    if (!doneTyping || stage !== 0) return
    const a = setTimeout(() => setStage(1), 500)
    return () => clearTimeout(a)
  }, [doneTyping, stage])
  useEffect(() => {
    if (stage !== 1) return
    const b = setTimeout(() => setStage(2), still() ? 0 : 1600)
    return () => clearTimeout(b)
  }, [stage])
  const pick = k => { setKey(k); setLang('en'); setRunId(r => r + 1) }
  const [kind, sevLabel] = SEV[sc.sev]
  return (
    <div ref={ref} className="aid">
      <div className="aid-chips" role="tablist">
        {Object.entries(SCEN).map(([k, v]) => (
          <button key={k} role="tab" aria-selected={k === key} className={k === key ? 'on' : ''} onClick={() => pick(k)}><span>{v.icon}</span>{t(`sc_${k}`)}</button>
        ))}
      </div>
      <div className="aid-stage">
        <div className="aid-form" key={`f${key}${runId}`}>
          <div className="aid-top"><span className="aid-dot" />{t('reportIncident')}</div>
          <label>{t('resident')}<div className="aid-in">{sc.who}</div></label>
          <label>{t('category')}<div className="aid-in">{sc.cat.en}</div></label>
          <label>{t('whatHappened')}<div className="aid-in tall">{typed}{stage === 0 && <i className="caret" />}</div></label>
          <div className={`aid-submit ${stage >= 1 ? 'pressed' : ''}`}>{stage === 1 ? <><span className="spinner" /> {t('aiThinking')}</> : stage === 2 ? `✓ ${t('recordSaved')}` : t('submit')}</div>
        </div>
        <div className={`aid-ai ${stage === 2 ? 'show' : ''}`} aria-live="polite">
          {stage === 2 && (
            <div className={lang === 'en' ? '' : lang} key={`r${key}${runId}${lang}`}>
              <div className="aid-ai-head"><span className="ai-badge">✦ AI</span><b>{t('aiReview')}</b>
                <span className="aid-langs">{LANGS.filter(([k]) => k !== lang).map(([k, , short]) => <button key={k} className="aid-lang" onClick={() => setLang(k)}>{short}</button>)}</span></div>
              <span className={`pill pill-${kind} aid-sev`}>{sevLabel[lang]}</span>
              <h4>{t('aiMissing')}</h4>
              <ul>{sc.missing[lang].map((x, i) => <li key={i} style={{ '--i': i }}>{x}</li>)}</ul>
              <h4>{t('aiTasks')}</h4>
              <ul className="steps-ok">{sc.next[lang].map((x, i) => <li key={i} style={{ '--i': i + 2 }}>{x}</li>)}</ul>
            </div>
          )}
          {stage < 2 && <div className="aid-wait"><span className="ai-badge">✦ AI</span><p>{stage === 1 ? t('aiThinking') : t('aiWaiting')}</p><div className="aid-skel"><i /><i /><i /></div></div>}
        </div>
      </div>
      <button className="linkish aid-replay" onClick={() => setRunId(r => r + 1)}>↻ {t('replay')}</button>
    </div>
  )
}

const DEMO = {
  en: { h: 'Good morning, Anita', a: 'Give insulin to Lakshmi', b: 'Report an incident', c: 'AI: Doctor review within 24 hours' },
  ta: { h: 'காலை வணக்கம், அனிதா', a: 'லக்ஷ்மிக்கு இன்சுலின்', b: 'சம்பவத்தைப் பதிவு செய்', c: 'AI: 24 மணிக்குள் மருத்துவர் ஆய்வு' },
  hi: { h: 'सुप्रभात, अनीता', a: 'लक्ष्मी को इंसुलिन दें', b: 'घटना दर्ज करें', c: 'AI: 24 घंटे में डॉक्टर जाँच' },
}
function TamilDemo() {
  const [l, setL] = useState('en')
  useEffect(() => { if (still()) return; const id = setInterval(() => setL(x => (x === 'en' ? 'ta' : x === 'ta' ? 'hi' : 'en')), 2600); return () => clearInterval(id) }, [])
  const d = DEMO[l]
  return (
    <div className="tdemo">
      <div className="tdemo-sw">{LANGS.map(([k, , short]) => <button key={k} className={`${l === k ? 'on' : ''} ${k}`} onClick={() => setL(k)}>{short}</button>)}</div>
      <div className={`tdemo-card ${l === 'en' ? '' : l}`} key={l}>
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
        <nav className="l-nav"><a href="#features">{t('features')}</a><a href="#day">{t('demoKick')}</a></nav>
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
              <a className="btn btn-outline-light btn-lg" href="#day">{t('seeDemo')}</a>
            </div>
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

        <section className="lp-sec" id="day"><div className="w">
          <Reveal><span className="kicker">{t('demoKick')}</span><h2>{t('demoTitle')}</h2><p className="lead">{t('demoSub')}</p></Reveal>
          <Reveal><AiDemo /></Reveal>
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
