import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      // Deuda conocida: quedan usos de `any` en las pantallas clínicas. Se avisa sin
      // bloquear para que el resto de reglas sí pueda bloquear el CI; el objetivo es
      // reducir este número y volver a 'error'.
      '@typescript-eslint/no-explicit-any': 'warn',
      // Reglas nuevas del compilador de React: se avisa hasta revisar esos componentes.
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/immutability': 'warn',
    },
  },
])
