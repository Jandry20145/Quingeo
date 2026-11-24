import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'

// Bootstrap
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
// Tipografía del tema Dose, servida por la propia app para que funcione sin conexión
import '@fontsource/schibsted-grotesk/latin-700.css'
import '@fontsource/instrument-sans/latin-400.css'
import '@fontsource/instrument-sans/latin-500.css'
import '@fontsource/dm-mono/latin-400.css'
import '@fontsource/dm-mono/latin-500.css'
import './index.css'

// Initialize sync service
import { syncService } from './services/syncService'
syncService.initAutoSync()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
