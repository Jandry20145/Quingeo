import React from 'react'
import ReactDOM from 'react-dom/client'
import 'bootstrap/dist/css/bootstrap.min.css'
import './index.css'
import App from './App'
import { DEMO } from './config/demo'
import { API_BASE_URL } from './services/authSession'
import { syncService } from './services/syncService'

// Tras publicar una versión nueva, una pestaña abierta puede pedir una pantalla que ya no
// existe: se recarga una sola vez para tomar la versión actual.
window.addEventListener('vite:preloadError', evento => {
  const ultima = Number(sessionStorage.getItem('recargaPorVersion') ?? 0)
  if (Date.now() - ultima < 10_000) return
  evento.preventDefault()
  sessionStorage.setItem('recargaPorVersion', String(Date.now()))
  window.location.reload()
})

async function arrancar() {
  if (DEMO) {
    const { instalarServidorDemo } = await import('./demo/servidor')
    instalarServidorDemo(API_BASE_URL)
  }
  syncService.initAutoSync()
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  )
}

arrancar()
