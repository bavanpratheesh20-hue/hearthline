import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './lib/auth'
import { LangProvider } from './lib/i18n'
import { applyTextSize } from './lib/textSize'
import './styles.css'

applyTextSize()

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
