import { LogoMark } from './Logo'

// The logo's line runs across the top of each page. The little house slides to
// the page you are on, and a glow runs along the line when you move.
export default function HearthLine({ index, count, routeKey }) {
  const pct = count > 0 ? ((index + 0.5) / count) * 100 : 50
  return (
    <div className="hline" aria-hidden="true">
      <div className="hline-track" />
      <div className="hline-glow" key={routeKey} />
      <div className="hline-house" style={{ left: `${pct}%` }}>
        <span key={routeKey} className="hline-pulse"><LogoMark size={30} color="currentColor" heart="var(--heart)" /></span>
      </div>
    </div>
  )
}
