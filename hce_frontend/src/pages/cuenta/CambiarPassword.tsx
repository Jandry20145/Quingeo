import { useState } from 'react';
import { API_BASE_URL, handleUnauthorized } from '../../services/authSession';

const MINIMO = 8;

export default function CambiarPassword() {
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetida, setRepetida] = useState('');
  const [error, setError] = useState('');
  const [exito, setExito] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setExito(false);

    if (nueva.length < MINIMO) {
      setError(`La contraseña nueva debe tener al menos ${MINIMO} caracteres.`);
      return;
    }
    if (nueva !== repetida) {
      setError('Las dos contraseñas nuevas no coinciden.');
      return;
    }

    setEnviando(true);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/password`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passwordActual: actual, passwordNueva: nueva })
      });

      if (response.status === 401 || response.status === 403) {
        handleUnauthorized();
        return;
      }
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || 'No se pudo cambiar la contraseña.');
      }

      setExito(true);
      setActual('');
      setNueva('');
      setRepetida('');
    } catch (err) {
      setError(err instanceof Error && err.message !== 'Failed to fetch'
        ? err.message
        : 'No hay conexión con el servidor. Inténtelo de nuevo cuando tenga conexión.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 480 }}>
      <h4 className="fw-bold text-primary mb-1">Cambiar contraseña</h4>
      <p className="text-muted small mb-4">Necesita conexión con el servidor para cambiarla.</p>

      <form onSubmit={enviar} className="card border-0 shadow-sm p-4">
        <div className="mb-3">
          <label htmlFor="password-actual" className="form-label small fw-bold text-secondary">Contraseña actual</label>
          <input id="password-actual" type="password" className="form-control" autoComplete="current-password"
            value={actual} onChange={e => setActual(e.target.value)} required />
        </div>
        <div className="mb-3">
          <label htmlFor="password-nueva" className="form-label small fw-bold text-secondary">Contraseña nueva</label>
          <input id="password-nueva" type="password" className="form-control" autoComplete="new-password"
            value={nueva} onChange={e => setNueva(e.target.value)} required minLength={MINIMO} />
          <div className="form-text">Mínimo {MINIMO} caracteres.</div>
        </div>
        <div className="mb-4">
          <label htmlFor="password-repetida" className="form-label small fw-bold text-secondary">Repita la contraseña nueva</label>
          <input id="password-repetida" type="password" className="form-control" autoComplete="new-password"
            value={repetida} onChange={e => setRepetida(e.target.value)} required />
        </div>

        {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
        {exito && <div className="alert alert-success py-2 small" role="status">Contraseña actualizada.</div>}

        <button type="submit" className="btn btn-primary fw-bold" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Guardar contraseña'}
        </button>
      </form>
    </div>
  );
}
