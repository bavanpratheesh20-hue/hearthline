import { createContext, useContext, useState } from 'react'

const AuthCtx = createContext(null)
const KEY = 'hearthline.user'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null }
  })
  const signIn = u => { localStorage.setItem(KEY, JSON.stringify(u)); setUser(u) }
  const signOut = () => { localStorage.removeItem(KEY); setUser(null) }
  const isAdmin = (user?.role || '').toLowerCase() === 'admin'
  return <AuthCtx.Provider value={{ user, isAdmin, signIn, signOut }}>{children}</AuthCtx.Provider>
}
export const useAuth = () => useContext(AuthCtx)
