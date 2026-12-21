// Incident pattern alert: 2+ incidents for one resident in the last 7 days (0 credits, uses loaded data).
const days = d => (Date.now() - new Date(d).getTime()) / 864e5
export function incidentPatterns(incidents) {
  const by = {}
  for (const x of incidents || []) {
    const d = x.created_at || x.incident_date
    if (!x.resident_id || !d || days(d) > 7) continue
    ;(by[x.resident_id] = by[x.resident_id] || []).push(x)
  }
  return Object.entries(by).filter(([, l]) => l.length >= 2).map(([resident_id, list]) => {
    const cats = {}
    list.forEach(x => { cats[x.category || 'Other'] = (cats[x.category || 'Other'] || 0) + 1 })
    return { resident_id, count: list.length, cats: Object.entries(cats).map(([c, n]) => `${n} ${c}`).join(', ') }
  })
}
export const patternText = (p, lang) => lang === 'hi'
  ? `⚠ 7 दिनों में ${p.count} घटनाएँ (${p.cats})। देखभाल योजना की समीक्षा करें।`
  : lang === 'ta'
  ? `⚠ 7 நாட்களில் ${p.count} சம்பவங்கள் (${p.cats}). பராமரிப்பு திட்டத்தை மறுபரிசீலனை செய்யவும்.`
  : `⚠ ${p.count} incidents in 7 days (${p.cats}). Review the care plan.`
