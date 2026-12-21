import { useState } from 'react'

// Text size for accessibility (0 credits). Every font size in styles.css is multiplied by --fs.
const KEY = 'hearthline.textSize'
export const TEXT_SIZES = { sm: 0.9, md: 1, lg: 1.15, xl: 1.3 }
const read = () => (TEXT_SIZES[localStorage.getItem(KEY)] ? localStorage.getItem(KEY) : 'md')
export const applyTextSize = (k = read()) => document.documentElement.style.setProperty('--fs', TEXT_SIZES[k] ?? 1)

export function useTextSize() {
  const [size, set] = useState(read)
  const setSize = k => { localStorage.setItem(KEY, k); applyTextSize(k); set(k) }
  return [size, setSize]
}
