// The daily update for a resident's family, in English or Tamil (0 credits).
// It only states what is recorded in the app. Staff read it before they press Send.
import { isCancelled, isDone, isOpen, localDay } from './tasks'

// What the resident is to the person who admitted them, e.g. a son's update says "your mother".
const KIN = {
  Son: ['mother', 'father', 'தாயார்', 'தந்தை'], Daughter: ['mother', 'father', 'தாயார்', 'தந்தை'],
  Husband: ['wife', 'husband', 'மனைவி', 'கணவர்'], Wife: ['wife', 'husband', 'மனைவி', 'கணவர்'],
  Brother: ['sister', 'brother', 'சகோதரி', 'சகோதரர்'], Sister: ['sister', 'brother', 'சகோதரி', 'சகோதரர்'],
  Grandchild: ['grandmother', 'grandfather', 'பாட்டி', 'தாத்தா'],
}
const CAT_TA = { Fall: 'கீழே விழுதல்', Medication: 'மருந்து தொடர்பானது', Behaviour: 'நடத்தை மாற்றம்', Injury: 'காயம்', Illness: 'உடல்நலக் குறைவு', Other: 'மற்றவை' }
const CAT_EN = { Medication: 'Medication issue', Behaviour: 'Change in behaviour', Other: 'Other incident' }

export function kinWord(r, l) {
  const k = KIN[r.guardian_relation], i = { female: 0, male: 1 }[String(r.gender || '').toLowerCase()]
  return k && i !== undefined ? k[i + (l === 'ta' ? 2 : 0)] : ''
}

const clock = d => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase()
const at = (day, time) => (time ? clock(new Date(`${day}T${time}`)) : '')

function build({ r, tasks, incidents, carer, l, bold, now, max }) {
  const ta = l === 'ta', T = (en, tam) => (ta ? tam : en), h = s => (bold ? `*${s}*` : s)
  const today = localDay(now), tmr = new Date(now); tmr.setDate(tmr.getDate() + 1); const tomorrow = localDay(tmr)
  const mine = tasks.filter(x => x.resident_id === r.resident_id && !isCancelled(x))
  const name = x => x.task_title || T('Care task', 'பராமரிப்பு பணி')
  const byTime = (a, b) => String(a.due_time || '').localeCompare(String(b.due_time || ''))
  // Anything finished today counts, plus today's tasks.
  const done = mine.filter(x => isDone(x) && (x.completed_at ? localDay(x.completed_at) === today : x.due_date === today)).sort(byTime)
  const left = mine.filter(x => isOpen(x) && x.due_date === today).sort(byTime)
  const next = mine.filter(x => isOpen(x) && x.due_date === tomorrow).sort(byTime)
  const inc = incidents.filter(x => x.resident_id === r.resident_id && (x.incident_date || localDay(x.created_at)) === today)
  const list = (rows, line) => [...rows.slice(0, max).map(x => `• ${line(x)}`), ...(rows.length > max ? [T(`• and ${rows.length - max} more`, `• மேலும் ${rows.length - max}`)] : [])]
  const planned = day => x => [name(x), at(day, x.due_time)].filter(Boolean).join(', ')

  const hr = now.getHours()
  const hello = hr < 12 ? T('Good morning', 'காலை வணக்கம்') : hr < 17 ? T('Good afternoon', 'மதிய வணக்கம்') : T('Good evening', 'மாலை வணக்கம்')
  const kin = kinWord(r, l), who = String(r.guardian_name || '').trim()
  const date = now.toLocaleDateString(ta ? 'ta-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const total = done.length + left.length
  const out = [
    who ? T(`Dear ${who},`, `அன்புள்ள ${who},`) : T('Dear family,', 'அன்புள்ள குடும்பத்தினரே,'), '',
    T(`${hello} from Hearthline Care Home. Here is today's update about ${kin ? `your ${kin}, ` : ''}${r.full_name}.`,
      `${hello}. ஹார்த்லைன் பராமரிப்பு இல்லத்திலிருந்து ${kin ? `உங்கள் ${kin} ` : ''}${r.full_name} பற்றிய இன்றைய தகவல்.`),
    date, '',
    h(T('Care today', 'இன்றைய பராமரிப்பு')),
  ]
  if (!total) out.push(T('No care tasks were scheduled for today.', 'இன்று பராமரிப்பு பணிகள் எதுவும் திட்டமிடப்படவில்லை.'))
  else out.push(T(`${done.length} of ${total} care tasks are done.`, `${total} பணிகளில் ${done.length} முடிந்தன.`))
  out.push(...list(done, x => name(x) + (x.completed_at ? T(`, done at ${clock(new Date(x.completed_at))}`, `, முடிந்த நேரம் ${clock(new Date(x.completed_at))}`) : '')))
  if (left.length) out.push('', h(T('Still to be done today', 'இன்று இன்னும் செய்ய வேண்டியவை')), ...list(left, planned(today)))
  out.push('', h(T('Incidents', 'சம்பவங்கள்')))
  if (!inc.length) out.push(T('No incidents were recorded today.', 'இன்று எந்தச் சம்பவமும் பதிவாகவில்லை.'))
  else out.push(...list(inc, x => {
    const when = at(today, x.incident_time), what = ta ? CAT_TA[x.category] || x.category : CAT_EN[x.category] || x.category
    return [[what, when, x.location].filter(Boolean).join(', '), x.immediate_actions && T(`Action taken: ${x.immediate_actions}`, `எடுத்த நடவடிக்கை: ${x.immediate_actions}`)].filter(Boolean).join('. ')
  }))
  if (next.length) out.push('', h(T('Planned for tomorrow', 'நாளைய திட்டம்')), ...list(next, planned(tomorrow)))
  if (carer) out.push('', T(`${r.full_name}'s caregiver is ${carer}.`, `பராமரிப்பாளர்: ${carer}.`))
  out.push('', T('If you have any questions or would like to speak with us, please call or reply to this message.', 'கேள்விகள் இருந்தால் எங்களை அழைக்கவும் அல்லது இந்தச் செய்திக்குப் பதிலளிக்கவும்.'), '', T('Warm regards,', 'அன்புடன்,'), 'Hearthline Care Home')
  return out.join('\n')
}

// Links that carry the message have a length limit, and Tamil takes far more room, so long lists are shortened to fit.
export function familyUpdate(o) {
  const args = { now: new Date(), ...o }
  let text = ''
  for (let max = 8; max >= 1; max--) { text = build({ ...args, max }); if (encodeURIComponent(text).length < 7000) break }
  return text
}
