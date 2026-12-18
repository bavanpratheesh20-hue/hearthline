import { Link } from 'react-router-dom'
import Logo from '../components/Logo'
import LangToggle from '../components/LangToggle'
import { useLang } from '../lib/i18n'
import { useAuth } from '../lib/auth'

const fIcons = [
  'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c.8-4 3.6-6 7-6s6.2 2 7 6M16 3.5a4 4 0 0 1 0 7.5',
  'M5 4h14v17H5zM9 11l2 2 4-4M9 17h6',
  'M12 3l1.8 4.6L18.5 9l-4.7 1.6L12 15l-1.8-4.4L5.5 9l4.7-1.4zM18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z',
  'M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6zM12 8v5M12 16.5v.5',
  'M4 20V10M10 20V4M16 20v-7M21 20H3',
]

export default function Landing() {
  const { t } = useLang()
  const { user } = useAuth()
  const loginTo = user ? '/app/dashboard' : '/login'
  return (
    <div className="landing">
      <header className="l-head"><div className="w">
        <Link to="/"><Logo light /></Link>
        <nav className="l-nav"><a href="#features">{t('features')}</a><a href="#how">{t('howItWorks')}</a></nav>
        <LangToggle dark />
        <Link className="btn btn-primary" to={loginTo}>{t('staffLogin')} →</Link>
      </div></header>

      <section className="hero"><div className="w hero-grid">
        <div>
          <span className="kick">{t('kicker')}</span>
          <h1>{t('heroTitleA')} <em>{t('heroTitleB')}</em></h1>
          <p className="sub">{t('heroSub')}</p>
          <div className="cta">
            <Link className="btn btn-primary btn-lg" to={loginTo}>{t('staffLogin')}</Link>
            <a className="btn btn-outline-light btn-lg" href="#features">{t('seeFeatures')}</a>
          </div>
          <div className="trust"><span><i />{t('trust1')}</span><span><i />{t('trust2')}</span><span><i />{t('trust3')}</span></div>
        </div>
        <div className="preview" aria-hidden="true">
          <div className="pv-side"><Logo light size={20} /><b className="on">{t('dashboard')}</b><b>{t('residents')}</b><b>{t('tasks')}</b><b>{t('incidents')}</b><b>{t('claims')}</b><b>{t('compliance')}</b></div>
          <div className="pv-main">
            <div className="pv-title">{t('goodMorning')}, Anita</div>
            <div className="pv-cards">
              <div><small>{t('totalResidents')}</small><b>42</b></div>
              <div><small>{t('pendingTasks')}</small><b>17</b></div>
              <div><small>{t('totalIncidents')}</small><b>3</b></div>
            </div>
            <div className="pv-ai"><span className="ai-badge">✦ AI</span> {t('f5d')}</div>
            <div className="pv-row"><span>Morning medication</span><span className="pill pill-ok">{t('completed')}</span></div>
            <div className="pv-row"><span>Fall-risk check</span><span className="pill pill-warn">{t('pending')}</span></div>
            <div className="pv-row"><span>Care plan review</span><span className="pill pill-bad">{t('overdue')}</span></div>
          </div>
        </div>
      </div></section>

      <section className="feat" id="features"><div className="w">
        <h2>{t('featTitle')}</h2>
        <p className="lead">{t('featLead')}</p>
        <div className="fgrid">
          {[1, 2, 3, 4, 5].map((n, i) => (
            <div className="fcard" key={n}>
              <div className="ficon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={fIcons[i]} /></svg></div>
              <h3>{t(`f${n}t`)}</h3><p>{t(`f${n}d`)}</p>
            </div>
          ))}
        </div>
      </div></section>

      <section className="how" id="how"><div className="w">
        <h2>{t('howItWorks')}</h2>
        <div className="steps">
          {[1, 2, 3].map(n => <div className="step" key={n}><b>{t(`s${n}t`)}</b><p>{t(`s${n}d`)}</p></div>)}
        </div>
      </div></section>

      <div className="w"><div className="band">
        <div><h2>{t('ready')}</h2><p>{t('readySub')}</p></div>
        <Link className="btn btn-primary btn-lg" to={loginTo}>{t('staffLogin')}</Link>
      </div></div>

      <footer className="l-foot"><div className="w">
        <span><b>Hearthline</b> · {t('footer')}</span>
        <span>{t('tagline')}</span>
      </div></footer>
    </div>
  )
}
