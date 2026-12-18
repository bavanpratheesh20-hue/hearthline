import { api } from '../lib/api'
import { useLang } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { ErrorBox, Loading, PageHead, Pill } from '../components/ui'

const pretty = k => k.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
// The row's own status column is shown as the coloured pill instead, so it
// is not listed twice.
const HIDE = ['id', 'created_at']
const isStatus = k => /status$/i.test(k)

export default function Compliance() {
  const { t } = useLang()
  const list = useLoad(() => api.compliance(), [])
  const rows = list.data || []
  const cols = rows[0] ? Object.keys(rows[0]).filter(k => !HIDE.includes(k) && !isStatus(k)) : []
  return (
    <div className="stack">
      <PageHead title={t('complianceTitle')} sub={t('complianceSub')}>
        <button className="btn btn-ghost" onClick={list.reload}>{t('refresh')}</button>
      </PageHead>
      {list.loading ? <Loading /> : list.error ? <ErrorBox error={list.error} onRetry={list.reload} /> : rows.length === 0 ? (
        <div className="panel all-good"><span className="big-check">✓</span><p>{t('noCompliance')}</p></div>
      ) : (
        <div className="panel table-wrap">
          <table>
            <thead><tr>{cols.map(c => <th key={c}>{pretty(c)}</th>)}<th>{t('status')}</th></tr></thead>
            <tbody>{rows.map((r, i) => <tr key={i} className="rise" style={{ '--i': Math.min(i, 10) }}>{cols.map(c => <td key={c}>{String(r[c] ?? '—')}</td>)}<td><Pill kind="bad">{t('overdue')}</Pill></td></tr>)}</tbody>
          </table>
        </div>
      )}
    </div>
  )
}
