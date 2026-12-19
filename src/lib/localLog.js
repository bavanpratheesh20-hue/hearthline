// Incidents and claims filed from this browser, kept so the care timeline can
// show them. The backend has no route to list them yet.
const KEY = 'hearthline.log'
export function readLog() {
  try { return JSON.parse(localStorage.getItem(KEY)) || [] } catch { return [] }
}
export function addLog(entry) {
  const list = [{ ...entry, at: new Date().toISOString() }, ...readLog()].slice(0, 200)
  localStorage.setItem(KEY, JSON.stringify(list))
}
