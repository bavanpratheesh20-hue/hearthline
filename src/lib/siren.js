// Alert sounds made with the Web Audio API (no sound files needed).
// Emergency = loud two-tone siren. Announcement = soft repeating chime.
let ctx = null, timer = null, nodes = null

const PREF = 'hearthline.sound'
export function getSound() {
  try { return { on: true, vol: 70, ...JSON.parse(localStorage.getItem(PREF)) } } catch { return { on: true, vol: 70 } }
}
export function setSound(s) { localStorage.setItem(PREF, JSON.stringify(s)) }
const level = () => { const s = getSound(); return s.on ? s.vol / 100 : 0 }

export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
  } catch { /* no audio */ }
}

export function startSiren() {
  unlockAudio()
  if (!ctx || nodes || !level()) return
  const osc = ctx.createOscillator(), gain = ctx.createGain()
  osc.type = 'sawtooth'; gain.gain.value = 0.35 * level()
  osc.connect(gain).connect(ctx.destination); osc.start()
  let hi = false
  const sweep = () => { hi = !hi; osc.frequency.cancelScheduledValues(ctx.currentTime); osc.frequency.linearRampToValueAtTime(hi ? 1250 : 650, ctx.currentTime + 0.45) }
  osc.frequency.value = 650; sweep(); timer = setInterval(sweep, 500)
  nodes = { osc, gain }
}

// One gentle "ding-dong" (two soft bell notes).
function chimeOnce() {
  if (!ctx || !level()) return
  ;[[880, 0], [659, 0.45]].forEach(([f, at]) => {
    const osc = ctx.createOscillator(), gain = ctx.createGain(), t0 = ctx.currentTime + at
    osc.type = 'sine'; osc.frequency.value = f
    gain.gain.setValueAtTime(0, t0); gain.gain.linearRampToValueAtTime(0.3 * level(), t0 + 0.02); gain.gain.exponentialRampToValueAtTime(0.001, t0 + 1.4)
    osc.connect(gain).connect(ctx.destination); osc.start(t0); osc.stop(t0 + 1.5)
  })
}

export function startChime() {
  unlockAudio()
  if (!ctx || nodes) return
  chimeOnce(); timer = setInterval(chimeOnce, 4000)
  nodes = { chime: true }
}

export function startAlarm(emergency) { return emergency ? startSiren() : startChime() }

export function stopSiren() {
  clearInterval(timer); timer = null
  if (nodes?.osc) { try { nodes.osc.stop() } catch { /* already stopped */ } }
  nodes = null
}

// For the "Test sound" buttons in Settings.
export function testSound(emergency) {
  stopSiren(); startAlarm(emergency)
  setTimeout(stopSiren, emergency ? 2000 : 2500)
}
