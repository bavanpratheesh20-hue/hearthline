export function LogoMark({ size = 34, color = '#3B8C9F', heart }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M4 54H14V31L32 14L50 31V54H60" fill="none" stroke={color} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M32 50.5c-6.4-4.2-10-7.6-10-11.4a5 5 0 0 1 10-1.6a5 5 0 0 1 10 1.6c0 3.8-3.6 7.2-10 11.4z" fill={heart || color} />
    </svg>
  )
}
export default function Logo({ light, size = 34 }) {
  return (
    <span className={`logo ${light ? 'logo-light' : ''}`}>
      <LogoMark size={size} color={light ? '#FFFFFF' : '#3B8C9F'} heart={light ? '#7FD0E0' : '#3B8C9F'} />
      <span><b>Hearth</b>line</span>
    </span>
  )
}
