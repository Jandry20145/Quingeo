import { ROLES_DEMO, type RolDemo } from '../config/demo';

const NOMBRES: Record<RolDemo, string> = { medico: 'Médico', admin: 'Administrador' };

export function FranjaDemo({ rol, onCambiar }: { rol?: string; onCambiar: (rol: RolDemo) => void }) {
  return (
    <div className="franja">
      <span>Demostración con pacientes ficticios. No escriba datos reales.</span>
      <div className="franja-acciones" role="group" aria-label="Ver la demostración como">
        {ROLES_DEMO.map(({ id }) => (
          <button key={id} type="button" aria-pressed={rol === id} onClick={() => onCambiar(id)}>{NOMBRES[id]}</button>
        ))}
      </div>
    </div>
  );
}
