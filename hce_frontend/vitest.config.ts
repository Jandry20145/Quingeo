import { defineConfig } from 'vitest/config'

// Configuración separada de vite.config.ts para que los tests no carguen el plugin PWA.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
