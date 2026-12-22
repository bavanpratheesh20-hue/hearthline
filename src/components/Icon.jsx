const I = {
  home: 'M3 11 12 3l9 8M5 10v11h5v-6h4v6h5V10',
  dashboard: 'M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z',
  residents: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c.8-4 3.6-6 7-6s6.2 2 7 6M16 3.5a4 4 0 0 1 0 7.5M19 15c1.7.9 2.7 2.8 3 6',
  tasks: 'M5 4h14v17H5zM9 11l2 2 4-4M9 17h6',
  report: 'M12 3 2 20h20zM12 10v4M12 17v.5',
  incidents: 'M12 3 2 20h20zM12 10v4M12 17v.5',
  claims: 'M4 6h16v12H4zM4 10h16M8 15h3',
  compliance: 'M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6zM9 12l2 2 4-4',
  shifts: 'M4 5h16v16H4zM4 10h16M9 3v4M15 3v4M8 14h3M13 14h3M8 18h3',
  leave: 'M4 5h16v16H4zM4 10h16M9 3v4M15 3v4M9 15l2 2 4-4',
  reports: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.1V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 20.9 10H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  menu: 'M4 6h16M4 12h16M4 18h16',
  bell: 'M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9M10 20.5h4',
  megaphone: 'M4 10v4h3l9 5V5L7 10zM7 14l1.5 6h2.5l-1.2-5M19 9.5a4 4 0 0 1 0 5',
  siren: 'M6 18v-6a6 6 0 0 1 12 0v6M4 18h16v3H4zM12 2v2M4.5 4.5 6 6M19.5 4.5 18 6',
}

// One line-icon style for the whole app.
export default function Icon({ k, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={I[k]} /></svg>
  )
}
