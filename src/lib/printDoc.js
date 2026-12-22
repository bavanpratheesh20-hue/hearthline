import manrope from '@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2?url'
import manropeExt from '@fontsource-variable/manrope/files/manrope-latin-ext-wght-normal.woff2?url'
import tamil from '@fontsource-variable/noto-sans-tamil/files/noto-sans-tamil-tamil-wght-normal.woff2?url'
// Clean printable documents opened in their own window (0 credits). Each one is a proper report, not a copy of the screen.
const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
export { esc }

// The fonts ship with the app, so a printout never depends on what the computer has installed.
// (A half-installed font is what made these print in slanted letters.)
// They are placed inside the document itself, so it can't print before they arrive.
const FACES = [['HL Sans', manrope, 'U+0000-00FF,U+2000-206F,U+2190-2193,U+2212'], ['HL Sans', manropeExt, 'U+0100-02BA,U+20A0-20C0'], ['HL Tamil', tamil, 'U+0B82-0BFA,U+200C-200D,U+25CC']]
const asData = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob) })
let faces = null
const loadFaces = () => (faces ||= Promise.all(FACES.map(async ([name, url, range]) => `@font-face{font-family:'${name}';font-style:normal;font-weight:200 800;src:url(${await asData(await (await fetch(url)).blob())}) format('woff2');unicode-range:${range}}`)).then(l => l.join('')).catch(() => { faces = null; return '' }))
const BASE = `
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font-family:'HL Sans','HL Tamil',Arial,sans-serif;font-style:normal;color:#1A2A2E;font-size:12px;line-height:1.5;font-variant-numeric:tabular-nums}
.doc{max-width:780px;margin:0 auto;padding:32px 36px}
.hd{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;padding-bottom:16px;border-bottom:1.5px solid #1C3A41;margin-bottom:20px}
.brand{display:flex;align-items:center;gap:7px;font-weight:800;font-size:13px;color:#1C3A41}.brand span{font-weight:500}.brand svg{width:22px;height:22px}
.hd h1{margin:10px 0 0;font-size:25px;line-height:1.15;font-weight:800;letter-spacing:-.02em;color:#14233F}
.meta{text-align:right;font-size:11.5px;color:#4F5E63;line-height:1.6}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);background:#EEF5F7;border-radius:10px;margin-bottom:20px}
.kpi{padding:13px 16px}.kpi b{display:block;font-size:24px;line-height:1.2;font-weight:800;letter-spacing:-.02em;color:#14233F}.kpi small{color:#4F5E63;font-size:11px;font-weight:600}
.kpi.bad b{color:#B42318}
h2{font-size:14.5px;font-weight:800;letter-spacing:-.005em;color:#14233F;margin:19px 0 5px;break-after:avoid}
table{width:100%;border-collapse:collapse}thead{display:table-header-group}tr{break-inside:avoid}
th{color:#4F5E63;text-align:left;font-size:11px;font-weight:700;padding:6px 10px 6px 0;border-bottom:1.5px solid #9DB4BB}
td{padding:6px 10px 6px 0;border-bottom:1px solid #E1E8EA;vertical-align:top}td:first-child{font-weight:700;color:#14233F}
.none{color:#5F6E73;margin:0}.tag{font-weight:700;color:#B42318}.tag.warn{color:#8A5200}.tag.ok{color:#256B2A}.tag.off{color:#5F6E73}
ul{margin:0;padding-left:17px}li{margin:3px 0}p{margin:0}
.sign{display:grid;grid-template-columns:1fr 1fr;gap:48px;margin-top:32px;font-size:11px;color:#4F5E63;break-inside:avoid}.sign div{border-top:1px solid #7F9299;padding-top:5px}
.ft{break-before:avoid;margin-top:12px;font-size:10px;color:#6B7B80}
@page{size:A4;margin:11mm 14mm} @media print{.doc{padding:0;max-width:none}}
`
const MARK = '<svg viewBox="0 0 64 64"><path d="M4 54H14V31L32 14L50 31V54H60" fill="none" stroke="#3B8C9F" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 50.5c-6.4-4.2-10-7.6-10-11.4a5 5 0 0 1 10-1.6a5 5 0 0 1 10 1.6c0 3.8-3.6 7.2-10 11.4z" fill="#3B8C9F"/></svg>'

export async function printDoc(title, body, extraCss = '') {
  const w = window.open('', '_blank', 'width=900,height=1000')
  if (!w) { window.print(); return }
  const fonts = await loadFaces()
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${fonts}${BASE}${extraCss}</style></head><body>${body}<script>window.onload=()=>{Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,2500))]).then(()=>setTimeout(()=>window.print(),150))}<\/script></body></html>`)
  w.document.close()
}

export const header = (title, sub) => `<div class="hd"><div><div class="brand">${MARK}<div>Hearth<span>line</span></div></div><h1>${esc(title)}</h1></div><div class="meta">${sub}</div></div>`
export const table = (cols, rows, empty) => rows.length
  ? `<table><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`
  : `<p class="none">${esc(empty)}</p>`
export const kpis = list => `<div class="kpis">${list.map(([n, l, bad]) => `<div class="kpi ${bad ? 'bad' : ''}"><b>${esc(n)}</b><small>${esc(l)}</small></div>`).join('')}</div>`
export const footer = () => `<div class="ft">Hearthline · printed ${esc(new Date().toLocaleString('en-IN'))} · confidential care record</div>`

// Ambulance token: a small wallet-size card (85 × 55 mm style) the driver can take.
export function printToken(r, f) {
  const css = `@page{size:A6 landscape;margin:6mm} body{font-size:11px}
.tok{width:100%;max-width:460px;margin:10px auto;border:2.5px solid #C0392B;border-radius:12px;overflow:hidden}
.th{background:#C0392B;color:#fff;padding:8px 12px;display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:13px}
.tb{padding:10px 12px;display:grid;grid-template-columns:1fr 1fr;gap:6px 14px}
.tb .full{grid-column:1/-1}.tb small{display:block;font-size:9px;color:#5F6E73;font-weight:600}.tb b{font-size:12.5px}
.al{background:#FDECEA;border-radius:6px;padding:5px 8px;color:#C0392B}.big{font-size:17px!important}`
  const cell = (l, v, cls = '') => `<div class="${cls}"><small>${esc(l)}</small><b>${esc(v || '—')}</b></div>`
  printDoc(`Emergency · ${r.full_name}`, `<div class="tok"><div class="th"><span>${esc(f.title)}</span><span>Hearthline</span></div><div class="tb">
${cell(f.name, r.full_name, 'full big')}${cell(f.age, `${r.age || '—'} · ${r.gender || ''}`)}${cell('ID', r.resident_id)}
${cell(f.allergies, r.known_allergies || 'None', r.known_allergies && !/^(none|nil|no)$/i.test(r.known_allergies.trim()) ? 'full al' : 'full')}${cell(f.conditions, r.medical_conditions, 'full')}${cell(f.meds, r.medication_details, 'full')}
${cell(f.contact, r.emergency_contact, 'full big')}</div></div>`, css)
}
