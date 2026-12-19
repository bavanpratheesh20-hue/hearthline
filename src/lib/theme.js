import { useEffect, useState } from 'react'

const KEY = 'hearthline.theme'
export function useTheme() {
  const [theme, setTheme] = useState(() => localStorage.getItem(KEY) || 'dark')
  useEffect(() => { localStorage.setItem(KEY, theme) }, [theme])
  return [theme, setTheme]
}
