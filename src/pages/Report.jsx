import Icon from '../components/Icon'
import { Link } from 'react-router-dom'
import { useLang, pick } from '../lib/i18n'

// Caregiver "Report" hub: file something new, or see what you filed before.
export default function Report() {
  const { t, lang } = useLang()
  const p = o => pick(lang, o)
  const Card = ({ to, state, icon, title, sub }) => (
    <Link to={to} state={state} className="panel report-choice"><span><Icon k={icon} size={24} /></span><div><b>{title}</b><small className="muted">{sub}</small></div><em>→</em></Link>
  )
  return (
    <div className="report-hub">
      <h3>{p({ en: 'Report something new', ta: 'புதிதாக பதிவு செய்', hi: 'कुछ नया दर्ज करें' })}</h3>
      <Card to="/app/incidents" state={{ open: true }} icon="incidents" title={t('reportIncident')} sub={p({ en: 'Fall, injury, behaviour… you can speak it too', ta: 'விழுதல், காயம், நடத்தை… குரலிலும் சொல்லலாம்', hi: 'गिरना, चोट, व्यवहार… बोलकर भी बता सकते हैं' })} />
      <Card to="/app/claims" state={{ open: true }} icon="claims" title={t('fileClaim')} sub={p({ en: 'Get back money you spent for a resident', ta: 'நீங்கள் செலவு செய்ததை திரும்பப் பெற', hi: 'निवासी पर खर्च किया पैसा वापस पाएँ' })} />
      <h3>{p({ en: 'What I filed before', ta: 'நான் முன்பு பதிவு செய்தவை', hi: 'मैंने पहले क्या दर्ज किया' })}</h3>
      <Card to="/app/incidents" state={{ list: true }} icon="tasks" title={t('myReports')} sub={t('myReportsSub')} />
      <Card to="/app/claims" state={{ list: true }} icon="reports" title={t('myClaims')} sub={t('myClaimsSub')} />
    </div>
  )
}
