import { useLang, LANGS } from '../lib/i18n'
export default function LangToggle({ dark }) {
  const { lang, setLang } = useLang()
  return (
    <div className={`lang ${dark ? 'lang-dark' : ''}`} role="group" aria-label="Language">
      {LANGS.map(([k, , short]) => <button key={k} className={`${k} ${lang === k ? 'on' : ''}`} onClick={() => setLang(k)} aria-pressed={lang === k}>{short}</button>)}
    </div>
  )
}
