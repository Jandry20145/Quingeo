import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  titulo: string;
  onCerrar: () => void;
  ancho?: 'normal' | 'amplio';
  children: ReactNode;
}

/** Diálogo nativo: retiene el foco, cierra con Escape o al tocar fuera y devuelve el foco al salir. */
export function Dialogo({ titulo, onCerrar, ancho = 'normal', children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    const origen = document.activeElement as HTMLElement | null;
    dialogo?.showModal();
    return () => { dialogo?.close(); origen?.focus?.(); };
  }, []);

  return (
    <dialog
      ref={ref}
      className={`dialogo dialogo--${ancho}`}
      aria-labelledby="dialogo-titulo"
      onCancel={e => { e.preventDefault(); onCerrar(); }}
      onMouseDown={e => { if (e.target === e.currentTarget) onCerrar(); }}
    >
      <div className="dialogo-contenido">
        <div className="modal-header">
          <h2 className="modal-title h5" id="dialogo-titulo">{titulo}</h2>
          <button type="button" className="btn-close" aria-label="Cerrar" onClick={onCerrar}></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
