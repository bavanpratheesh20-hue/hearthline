import { createContext, useContext, useState } from 'react'
import { clearData as clearCache } from './api'
import { clearSession } from './supa'

const AuthCtx = createContext(null)
const KEY = 'hearthline.user'
const ACC = 'hearthline.accounts' // accounts used on this device, for "Switch account"

const readAccounts = () => { try { return JSON.parse(localStorage.getItem(ACC)) || [] } catch { return [] } }

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null }
  })
  const [accounts, setAccounts] = useState(readAccounts)
  const signIn = u => {
    localStorage.setItem(KEY, JSON.stringify(u)); clearCache(); setUser(u)
    const list = [u, ...readAccounts().filter(a => a.worker_id !== u.worker_id)].slice(0, 5)
    localStorage.setItem(ACC, JSON.stringify(list)); setAccounts(list)
  }
  const signOut = () => { localStorage.removeItem(KEY); clearSession(); clearCache(); setUser(null) }
  const forget = id => { const list = readAccounts().filter(a => a.worker_id !== id); localStorage.setItem(ACC, JSON.stringify(list)); setAccounts(list) }
  const isAdmin = (user?.role || '').toLowerCase() === 'admin'
  return <AuthCtx.Provider value={{ user, isAdmin, signIn, signOut, accounts, forget }}>{children}</AuthCtx.Provider>
}
export const useAuth = () => useContext(AuthCtx)
