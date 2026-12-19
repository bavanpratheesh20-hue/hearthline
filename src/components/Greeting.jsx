import { useLang } from '../lib/i18n'

export default function Greeting({ name, sub }) {
  const { t, lang } = useLang()
  const hour = new Date().getHours()
  const greet = hour < 4 ? t('goodEvening') : hour < 12 ? t('goodMorning') : hour < 17 ? t('goodAfternoon') : t('goodEvening')
  return (
    <div className="greet">
      <p className="greet-date">{new Date().toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      <h1>{greet}, <span className="grad-text">{name}</span></h1>
      {sub && <p className="muted">{sub}</p>}
    </div>
  )
}

