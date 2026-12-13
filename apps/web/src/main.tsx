import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// The site's only font, Figtree, self-hosted (no request to Google Fonts): one variable font for
// every weight, latin and latin-ext subsets (French and Dutch accents).
import '@fontsource-variable/figtree'
import './i18n'
import './index.css'
import { App } from './App'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
