import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'

// Caregiver "Report" hub: file something new, or see what you filed before.
export default function Report() {
  const { t, lang } = useLang()
  const ta = lang === 'ta'
  const Card = ({ to, state, icon, title, sub }) => (
    <Link to={to} state={state} className="panel report-choice"><span>{icon}</span><div><b>{title}</b><small className="muted">{sub}</small></div><em>→</em></Link>
  )
  return (
    <div className="report-hub">
      <h3>{ta ? 'புதிதாக பதிவு செய்' : 'Report something new'}</h3>
      <Card to="/app/incidents" state={{ open: true }} icon="⚠️" title={t('reportIncident')} sub={ta ? 'விழுதல், காயம், நடத்தை… குரலிலும் சொல்லலாம் 🎤' : 'Fall, injury, behaviour… you can speak it too 🎤'} />
      <Card to="/app/claims" state={{ open: true }} icon="🧾" title={t('fileClaim')} sub={ta ? 'நீங்கள் செலவு செய்ததை திரும்பப் பெற' : 'Get back money you spent for a resident'} />
      <h3>{ta ? 'நான் முன்பு பதிவு செய்தவை' : 'What I filed before'}</h3>
      <Card to="/app/incidents" state={{ list: true }} icon="📋" title={t('myReports')} sub={t('myReportsSub')} />
      <Card to="/app/claims" state={{ list: true }} icon="💳" title={t('myClaims')} sub={t('myClaimsSub')} />
    </div>
  )
}
