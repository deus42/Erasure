import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/ibm-plex-serif/latin-400.css'
import '@fontsource/ibm-plex-serif/cyrillic-400.css'
import '@fontsource/ibm-plex-serif/latin-400-italic.css'
import '@fontsource/ibm-plex-serif/cyrillic-400-italic.css'
import '@fontsource/ibm-plex-serif/latin-500.css'
import '@fontsource/ibm-plex-serif/cyrillic-500.css'
import '@fontsource/onest/latin-400.css'
import '@fontsource/onest/cyrillic-400.css'
import '@fontsource/onest/latin-500.css'
import '@fontsource/onest/cyrillic-500.css'
import '@fontsource/onest/latin-600.css'
import '@fontsource/onest/cyrillic-600.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/cyrillic-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import '@fontsource/ibm-plex-mono/cyrillic-500.css'
import './index.css'
import './styles/level0-tokens.css'
import App from './App.tsx'
import { GAME_TITLE } from './content/brand'

document.title = GAME_TITLE
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
