// Loud two-tone siren made with the Web Audio API (no sound file needed).
let ctx = null, timer = null, nodes = null

export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
  } catch { /* no audio */ }
}

export function startSiren() {
  unlockAudio()
  if (!ctx || nodes) return
  const osc = ctx.createOscillator(), gain = ctx.createGain()
  osc.type = 'sawtooth'; gain.gain.value = 0.25
  osc.connect(gain).connect(ctx.destination); osc.start()
  let hi = false
  const sweep = () => { hi = !hi; osc.frequency.cancelScheduledValues(ctx.currentTime); osc.frequency.linearRampToValueAtTime(hi ? 1250 : 650, ctx.currentTime + 0.45) }
  osc.frequency.value = 650; sweep(); timer = setInterval(sweep, 500)
  nodes = { osc, gain }
}

export function stopSiren() {
  clearInterval(timer); timer = null
  if (nodes) { try { nodes.osc.stop() } catch { /* already stopped */ } nodes = null }
}
