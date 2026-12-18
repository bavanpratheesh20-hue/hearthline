import { useLang } from '../lib/i18n'
export default function LangToggle({ dark }) {
  const { lang, setLang } = useLang()
  return (
    <div className={`lang ${dark ? 'lang-dark' : ''}`} role="group" aria-label="Language">
      <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')} aria-pressed={lang === 'en'}>EN</button>
      <button className={`ta ${lang === 'ta' ? 'on' : ''}`} onClick={() => setLang('ta')} aria-pressed={lang === 'ta'}>தமிழ்</button>
    </div>
  )
}
