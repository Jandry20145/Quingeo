# SoftPediaCare: aplicación web

React 19, TypeScript, Vite y Dexie (IndexedDB). La descripción general y la instalación están
en el [README principal](../README.md).

| Comando | Qué hace |
|---|---|
| `npm run dev` | Desarrollo contra el servidor real (`VITE_API_URL`) |
| `npm run dev:demo` | Desarrollo con la demostración, sin servidor |
| `npm run build` | Compilación para la instalación real |
| `npm run build:demo` | Compilación de la demostración que se publica en Vercel |
| `npm test` | Pruebas |
| `npm run build:check` | Tipos y compilación |

**Demostración:** `src/demo/` simula el servidor dentro del navegador con pacientes ficticios.
Solo entra en la compilación `demo`; la instalación real no incluye ese código.

**Estilo:** los colores, tipos de letra y espacios salen de `src/styles/tokens.css`. El logo
está en `public/logo.svg` y en `src/components/Marca.tsx`.
