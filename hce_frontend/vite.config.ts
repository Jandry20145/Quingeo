import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Dirección para la imagen de vista previa: solo la define la demostración pública (.env.demo).
if (!process.argv.includes('demo')) process.env.VITE_URL_PUBLICA ??= ''

export default defineConfig(({ mode }) => ({
  base: '/',
  build: {
    // La política de seguridad (CSP) solo admite fuentes e imágenes servidas como archivos.
    assetsInlineLimit: 0,
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['logo.svg', 'apple-touch-icon.png'],
      manifest: {
        name: mode === 'demo' ? 'SoftPediaCare (demostración)' : 'SoftPediaCare',
        short_name: 'SoftPediaCare',
        description: 'Historia clínica pediátrica, con o sin internet',
        lang: 'es',
        theme_color: '#173b63',
        background_color: '#ffffff',
        display: 'standalone',
        icons: [
          { src: '/icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icono-adaptable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Todo lo que la app necesita para abrirse sin conexión, fuentes incluidas.
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
      },
    }),
  ],
}))
