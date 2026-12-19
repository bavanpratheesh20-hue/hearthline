import { isOverdue } from './tasks'

// A simple, explainable attention guide from what is in the resident's record.
// It is an estimate to help staff notice people, not a clinical score.
const WORDS = /fall|dementia|alzheimer|parkinson|stroke|heart|cardiac|diabet|kidney|renal|copd|asthma|bedridden|wheelchair|fracture|cancer|seizure|epilep|pressure|ulcer|bp|hypertension/gi
const none = v => !v || /^(none|nil|no|na|n\/a|-)$/i.test(String(v).trim())

export function riskOf(r, tasks = []) {
  let score = 0
  const age = Number(r.age)
  if (age >= 85) score += 2; else if (age >= 75) score += 1
  const text = `${r.medical_conditions || ''} ${r.care_requirements || ''}`
  score += Math.min(3, (text.match(WORDS) || []).length)
  if (!none(r.known_allergies)) score += 1
  if (tasks.some(x => x.resident_id === r.resident_id && isOverdue(x))) score += 2
  return score >= 5 ? 'high' : score >= 3 ? 'med' : 'low'
}

export const initials = name => (name || '?').trim().split(/\s+/).filter(w => !/^test$/i.test(w)).map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?'
