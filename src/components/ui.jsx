import { useLang } from '../lib/i18n'

export function errText(e, t) {
  if (['notInvited', 'alreadyUser', 'notConfirmed', 'signInAgain'].includes(e?.message)) return t(e.message)
  return e?.message === 'network' ? t('networkError') : t('error')
}

export function Loading() {
  const { t } = useLang()
  return <div className="state"><span className="spinner" />{t('loading')}</div>
}

export function ErrorBox({ error, onRetry }) {
  const { t } = useLang()
  if (!error) return null
  return (
    <div className="alert alert-bad" role="alert">
      <span>{errText(error, t)}</span>
      {onRetry && <button className="btn btn-ghost btn-sm" onClick={onRetry}>{t('retry')}</button>}
    </div>
  )
}

export function Toast({ msg }) {
  if (!msg) return null
  return <div className="toast" role="status">✓ {msg}</div>
}

export function Field({ label, children, wide, hint, req }) {
  return (
    <label className={`field ${wide ? 'wide' : ''}`}>
      <span>{label}{req && <i className="req" aria-hidden="true"> *</i>}{hint && <em> ({hint})</em>}</span>
      {children}
    </label>
  )
}

export function PageHead({ title, sub, children }) {
  return (
    <div className="page-head">
      <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
      <div className="page-actions">{children}</div>
    </div>
  )
}

export function Modal({ title, onClose, children }) {
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onClick={e => e.stopPropagation()}>
        <div className="modal-head"><h2 id="modal-title">{title}</h2><button className="x" onClick={onClose} aria-label="Close">×</button></div>
        {children}
      </div>
    </div>
  )
}

export function Required() {
  const { t } = useLang()
  return <p className="req-note wide"><i className="req">*</i> {t('requiredNote')}</p>
}

export function Pill({ kind = 'info', children }) {
  return <span className={`pill pill-${kind}`}>{children}</span>
}

const pretty = k => k.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
const AI_LABEL = { ai_summary: 'aiSummary', review_summary: 'aiSummary', missing_information: 'aiMissing', potential_issues: 'aiIssues', suggested_tasks: 'aiTasks', review_recommendation: 'aiRecommendation' }
const LISTY = /missing|issues|tasks/

// Shows whatever the AI sent back: an object as labelled rows, or plain text.
export function AiResult({ data, receipt }) {
  const { t } = useLang()
  if (data == null) return null
  let obj = data
  if (Array.isArray(obj)) obj = obj[0]
  const idKey = obj && typeof obj === 'object' ? Object.keys(obj).find(k => /(incident|reimbursement|claim|record)_?id$/i.test(k.trim())) : null
  const recordId = idKey ? String(obj[idKey]).trim() : receipt?.id
  return (
    <div className="ai-card rise">
      {receipt && (
        <div className="receipt">
          <span className="big-check sm">✓</span>
          <div>
            <b>{t('recordSaved')}{recordId ? <> · <span className="rid">{recordId}</span></> : null}</b>
            <small>{receipt.text}</small>
          </div>
        </div>
      )}
      <div className="ai-head"><span className="ai-badge">✦ AI</span><h3>{t('aiReview')}</h3></div>
      {typeof obj === 'object' && obj !== null ? (
        <dl className="ai-list">
          {Object.entries(obj).filter(([k, v]) => k !== idKey && v !== null && v !== '' && typeof v !== 'object').map(([k, v]) => {
            const key = k.trim()
            const parts = String(v).split(/,\s*/).filter(Boolean)
            const rec = key === 'review_recommendation'
            return (
              <div key={key}>
                <dt>{AI_LABEL[key] ? t(AI_LABEL[key]) : pretty(key)}</dt>
                <dd>
                  {rec ? <Pill kind={/ready/i.test(v) ? 'ok' : 'warn'}>{String(v)}</Pill>
                    : LISTY.test(key) && parts.length > 1 ? <ul>{parts.map((x, i) => <li key={i}>{x}</li>)}</ul>
                    : String(v)}
                </dd>
              </div>
            )
          })}
        </dl>
      ) : <p className="ai-text">{String(obj)}</p>}
      <p className="muted small">{t('aiNote')}</p>
    </div>
  )
}

export const today = () => new Date().toISOString().slice(0, 10)
export const nowTime = () => new Date().toTimeString().slice(0, 5)
