import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './Polish.css'
import App from './App.jsx'
import ErrorBoundary from './ErrorBoundary.jsx'
import { getSettings } from './settings.js'
import PwaStatus from './pwa/PwaStatus.jsx'
import './pwa/tablet.css'

getSettings() // kayıtlı ayarları (ör. animasyonları azalt) ilk çizimden önce uygula

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
      <PwaStatus />
    </ErrorBoundary>
  </StrictMode>,
)
