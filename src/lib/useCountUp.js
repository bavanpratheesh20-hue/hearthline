import { useEffect, useRef, useState } from 'react'

const still = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Counts a number up from where it was to its new value.
export function useCountUp(value, ms = 800) {
  const target = typeof value === 'number' && Number.isFinite(value) ? value : null
  const [shown, setShown] = useState(target ?? 0)
  const from = useRef(0)
  useEffect(() => {
    if (target == null) return
    if (still()) { setShown(target); from.current = target; return }
    const start = performance.now(), a = from.current
    let raf
    const tick = now => {
      const p = Math.min(1, (now - start) / ms)
      const e = 1 - Math.pow(1 - p, 3)
      setShown(Math.round(a + (target - a) * e))
      if (p < 1) raf = requestAnimationFrame(tick)
      else from.current = target
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return target == null ? value : shown
}
