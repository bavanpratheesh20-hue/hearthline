import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './lib/auth'
import { LangProvider } from './lib/i18n'
import { applyTextSize } from './lib/textSize'
import './styles.css'

applyTextSize()

// A tab left open during an update asks for page files that no longer exist: load the new version once.
window.addEventListener('vite:preloadError', e => {
  const last = Number(sessionStorage.getItem('hearthline.reloaded') || 0)
  if (Date.now() - last < 30000) return
  sessionStorage.setItem('hearthline.reloaded', String(Date.now())); e.preventDefault(); window.location.reload()
})

// After a failed submit, outline the fields that still need filling in.
document.addEventListener('invalid', e => e.target.form?.classList.add('tried'), true)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <LangProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </LangProvider>
    </BrowserRouter>
  </StrictMode>,
)
