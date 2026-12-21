// Clean printable documents opened in their own window (0 credits). Each one is a proper report, not a copy of the screen.
const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
export { esc }

const BASE = `
*{box-sizing:border-box} body{margin:0;font-family:'Noto Sans','Noto Sans Tamil',Segoe UI,Arial,sans-serif;color:#1A2A2E;font-size:12.5px;line-height:1.45}
.doc{max-width:780px;margin:0 auto;padding:28px 34px}
.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #3B8C9F;padding-bottom:10px;margin-bottom:18px}
.brand{font-weight:800;font-size:20px;color:#1C3A41}.brand span{color:#3B8C9F}.hd h1{margin:4px 0 0;font-size:15px;font-weight:700;color:#4F5E63}
.meta{text-align:right;font-size:11px;color:#4F5E63}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:18px}
.kpi{border:1px solid #CBD7DB;border-radius:8px;padding:10px 12px}.kpi b{display:block;font-size:22px;color:#1C3A41}.kpi small{color:#4F5E63;font-size:10.5px;text-transform:uppercase;letter-spacing:.04em}
.kpi.bad b{color:#C0392B}
h2{font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:#1C3A41;border-left:4px solid #3B8C9F;padding-left:8px;margin:20px 0 8px}
table{width:100%;border-collapse:collapse}th{background:#1C3A41;color:#fff;text-align:left;font-size:11px;padding:6px 8px}td{padding:6px 8px;border-bottom:1px solid #E1E8EA;vertical-align:top}
tr:nth-child(even) td{background:#F5F9FA}
.none{color:#4F5E63;font-style:italic}.tag{display:inline-block;border-radius:4px;padding:1px 6px;font-size:10.5px;font-weight:700;color:#fff;background:#C0392B}.tag.warn{background:#C98A12}.tag.ok{background:#2E8B57}
ul{margin:4px 0;padding-left:18px}
.sign{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:36px;font-size:11px;color:#4F5E63}.sign div{border-top:1px solid #9AA;padding-top:4px}
.ft{margin-top:24px;font-size:10px;color:#8A999E;text-align:center}
@page{size:A4;margin:12mm} @media print{.doc{padding:0}}
`

export function printDoc(title, body, extraCss = '') {
  const w = window.open('', '_blank', 'width=900,height=1000')
  if (!w) { window.print(); return }
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${BASE}${extraCss}</style></head><body>${body}<script>window.onload=()=>{setTimeout(()=>{window.print()},300)}<\/script></body></html>`)
  w.document.close()
}

export const header = (title, sub) => `<div class="hd"><div><div class="brand">Hearth<span>line</span></div><h1>${esc(title)}</h1></div><div class="meta">${sub}</div></div>`
export const table = (cols, rows, empty) => rows.length
  ? `<table><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`
  : `<p class="none">${esc(empty)}</p>`
export const kpis = list => `<div class="kpis">${list.map(([n, l, bad]) => `<div class="kpi ${bad ? 'bad' : ''}"><b>${esc(n)}</b><small>${esc(l)}</small></div>`).join('')}</div>`
export const footer = () => `<div class="ft">Hearthline · printed ${esc(new Date().toLocaleString('en-IN'))} · confidential care record</div>`

// Ambulance token: a small wallet-size card (85 × 55 mm style) the driver can take.
export function printToken(r, f) {
  const css = `@page{size:A6 landscape;margin:6mm} body{font-size:11px}
.tok{width:100%;max-width:460px;margin:10px auto;border:2.5px solid #C0392B;border-radius:12px;overflow:hidden}
.th{background:#C0392B;color:#fff;padding:8px 12px;display:flex;justify-content:space-between;align-items:center;font-weight:800;letter-spacing:.04em}
.tb{padding:10px 12px;display:grid;grid-template-columns:1fr 1fr;gap:6px 14px}
.tb .full{grid-column:1/-1}.tb small{display:block;font-size:9px;text-transform:uppercase;color:#7a868a;letter-spacing:.05em}.tb b{font-size:12.5px}
.al{background:#FDECEA;border-radius:6px;padding:5px 8px;color:#C0392B}.big{font-size:17px!important}
.cut{text-align:center;color:#999;font-size:9px;margin-top:6px}`
  const cell = (l, v, cls = '') => `<div class="${cls}"><small>${esc(l)}</small><b>${esc(v || '—')}</b></div>`
  printDoc(`Emergency · ${r.full_name}`, `<div class="tok"><div class="th"><span>🚑 ${esc(f.title)}</span><span>Hearthline</span></div><div class="tb">
${cell(f.name, r.full_name, 'full big')}${cell(f.age, `${r.age || '—'} · ${r.gender || ''}`)}${cell('ID', r.resident_id)}
${cell(f.allergies, r.known_allergies || 'None', 'full al')}${cell(f.conditions, r.medical_conditions, 'full')}${cell(f.meds, r.medication_details, 'full')}
${cell(f.contact, r.emergency_contact, 'full big')}</div></div><div class="cut">✂ — — — — — — — — — — — — — — — — — —</div>`, css)
}
