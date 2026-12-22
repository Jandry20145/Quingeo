/**
 * Demostración pública (`vite build --mode demo`): un servidor simulado dentro del navegador,
 * con pacientes ficticios. En la compilación normal vale `false` y ese código no se incluye.
 */
export const DEMO = import.meta.env.MODE === 'demo';

export type RolDemo = 'medico' | 'admin';

export const ROLES_DEMO: Array<{ id: RolDemo; etiqueta: string; detalle: string }> = [
  { id: 'medico', etiqueta: 'Entrar como médico', detalle: 'Pacientes, consultas e historiales' },
  { id: 'admin', etiqueta: 'Entrar como administrador', detalle: 'Además, las cuentas del personal' },
];
