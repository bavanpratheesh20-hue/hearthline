import { useState } from 'react'
import { useLang } from '../lib/i18n'
import { Pill } from './ui'
import { sevOf } from '../lib/reviews'

const split = v => (Array.isArray(v) ? v : String(v || '').split(/,\s*|\n|;\s*/)).map(x => String(x).trim()).filter(Boolean)
const pick = (o, ...keys) => { for (const k of keys) { const hit = Object.keys(o).find(x => x.trim() === k); if (hit && o[hit]) return o[hit] } return '' }

// The AI review as a triage card: priority badge, what's missing, next steps to tick.
export default function Triage({ data, severity, receipt }) {
  const { t } = useLang()
  const [ticked, setTicked] = useState({})
  let o = Array.isArray(data) ? data[0] : data
  if (typeof o !== 'object' || !o) o = { ai_summary: String(o ?? '') }
  const idKey = Object.keys(o).find(k => /(incident|record)_?id$/i.test(k.trim()))
  const recordId = idKey ? String(o[idKey]).trim() : ''
  const summary = pick(o, 'ai_summary', 'review_summary', 'summary')
  const missing = split(pick(o, 'missing_information'))
  const issues = split(pick(o, 'potential_issues'))
  const steps = split(pick(o, 'suggested_tasks', 'next_steps'))
  const rec = pick(o, 'review_recommendation')
  const sev = sevOf(severity)
  // Priority comes from the severity the carer chose, raised if the AI flags risks.
  const level = sev ? sev.v : issues.length && !/none/i.test(issues[0]) ? 'High' : 'Medium'
  const P = sevOf(level)
  const done = steps.filter((_, i) => ticked[i]).length
  return (
    <div className={`ai-card triage rise tri-${P.kind}`}>
      {receipt && (
        <div className="receipt">
          <span className="big-check sm">✓</span>
          <div><b>{t('recordSaved')}{recordId ? <> · <span className="rid">{recordId}</span></> : null}</b><small>{receipt.text}</small></div>
        </div>
      )}
      <div className="tri-top">
        <div className="ai-head"><span className="ai-badge">✦ AI</span><h3>{t('triageTitle')}</h3></div>
        <span className={`tri-badge ${P.kind}`}>{t('priority')}: {t(P.k)}</span>
      </div>
      <p className="ai-text">{summary || t('aiBusy')}</p>
      {missing.length > 0 && !/^none/i.test(missing[0]) && (
        <div className="tri-block warn"><h4>⚠ {t('aiMissing')}</h4><ul>{missing.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      )}
      {issues.length > 0 && !/^none/i.test(issues[0]) && (
        <div className="tri-block"><h4>{t('aiIssues')}</h4><ul>{issues.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      )}
      {steps.length > 0 && (
        <div className="tri-block steps">
          <h4>{t('nextSteps')} <small className="muted">{done}/{steps.length}</small></h4>
          {steps.map((x, i) => (
            <label key={i} className={`tri-step ${ticked[i] ? 'on' : ''}`}>
              <input type="checkbox" checked={!!ticked[i]} onChange={() => setTicked(s => ({ ...s, [i]: !s[i] }))} /> <span>{x}</span>
            </label>
          ))}
        </div>
      )}
      {rec && <p className="tri-rec">{t('aiRecommendation')}: <Pill kind={/ready|approve/i.test(rec) ? 'ok' : 'warn'}>{rec}</Pill></p>}
      <p className="muted small">{t('aiNote')}</p>
    </div>
  )
}
