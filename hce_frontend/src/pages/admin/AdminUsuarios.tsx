import { useCallback, useState, useEffect } from 'react';
import { KeyRound } from 'lucide-react';
import { Dialogo } from '../../components/Dialogo';
import { useToast } from '../../contexts/ToastContext';

const CARGOS: Record<string, string> = { admin: 'Administrador', medico: 'Médico', posgradista: 'Posgradista' };

interface Usuario {
  idPersonal: number;
  username: string;
  nombres: string;
  apellidos: string;
  cargo: string;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export default function AdminUsuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const { showSuccessToast } = useToast();
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  
  const [nuevoUsuario, setNuevoUsuario] = useState({
    username: '',
    password: '',
    nombres: '',
    apellidos: '',
    cargo: 'medico'
  });

  // Restablecer la contraseña de un usuario que la olvidó
  const [restablecer, setRestablecer] = useState<Usuario | null>(null);
  const [claveNueva, setClaveNueva] = useState('');
  const [errorClave, setErrorClave] = useState('');
  const [guardandoClave, setGuardandoClave] = useState(false);

  const abrirRestablecer = (u: Usuario) => {
    setRestablecer(u);
    setClaveNueva('');
    setErrorClave('');
  };

  const guardarClave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restablecer) return;
    if (claveNueva.length < 8) {
      setErrorClave('La contraseña nueva debe tener al menos 8 caracteres.');
      return;
    }
    setGuardandoClave(true);
    setErrorClave('');
    try {
      const response = await fetch(`${API_BASE_URL}/admin/usuarios/${encodeURIComponent(restablecer.username)}/password`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passwordNueva: claveNueva })
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || 'No se pudo restablecer la contraseña.');
      }
      showSuccessToast(`Contraseña de ${restablecer.username} restablecida. Pídale que la cambie al entrar.`);
      setRestablecer(null);
    } catch (err) {
      setErrorClave(err instanceof Error ? err.message : 'No se pudo restablecer la contraseña.');
    } finally {
      setGuardandoClave(false);
    }
  };

  const cargarUsuarios = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/usuarios`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Error al cargar usuarios');
      const data = await response.json();
      setUsuarios(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarUsuarios();
  }, [cargarUsuarios]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const response = await fetch(`${API_BASE_URL}/admin/usuarios`, {
        method: 'POST',
        credentials: 'include',
        headers: { 
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(nuevoUsuario)
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || data.message || 'Error al crear usuario');
      }

      showSuccessToast(`Usuario ${nuevoUsuario.username} creado`);
      setNuevoUsuario({ username: '', password: '', nombres: '', apellidos: '', cargo: 'medico' });
      cargarUsuarios();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Usuarios</h1>
          <p>Personal con acceso al sistema.</p>
        </div>
        <div className="page-header-actions">
          <button type="button" className="btn btn-light" onClick={cargarUsuarios}>
            Actualizar lista
          </button>
        </div>
      </header>

      <div className="row">
        <div className="col-lg-4">
          <div className="card p-4 mb-4">
            <h2 className="h5 mb-3">Nuevo usuario</h2>
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label htmlFor="usuario-1-usuario" className="form-label">Usuario</label>
                <input id="usuario-1-usuario" type="text" className="form-control" value={nuevoUsuario.username} onChange={e => setNuevoUsuario({...nuevoUsuario, username: e.target.value})} required />
              </div>
              <div className="mb-3">
                <label htmlFor="usuario-2-contrasena" className="form-label">Contraseña</label>
                <input id="usuario-2-contrasena" type="password" className="form-control" autoComplete="new-password" minLength={8} value={nuevoUsuario.password} onChange={e => setNuevoUsuario({...nuevoUsuario, password: e.target.value})} required />
              </div>
              <div className="mb-3">
                <label htmlFor="usuario-3-nombres" className="form-label">Nombres</label>
                <input id="usuario-3-nombres" type="text" className="form-control" value={nuevoUsuario.nombres} onChange={e => setNuevoUsuario({...nuevoUsuario, nombres: e.target.value})} required />
              </div>
              <div className="mb-3">
                <label htmlFor="usuario-4-apellidos" className="form-label">Apellidos</label>
                <input id="usuario-4-apellidos" type="text" className="form-control" value={nuevoUsuario.apellidos} onChange={e => setNuevoUsuario({...nuevoUsuario, apellidos: e.target.value})} required />
              </div>
              <div className="mb-3">
                <label htmlFor="usuario-5-cargo" className="form-label">Cargo</label>
                <select id="usuario-5-cargo" className="form-select" value={nuevoUsuario.cargo} onChange={e => setNuevoUsuario({...nuevoUsuario, cargo: e.target.value})}>
                  <option value="admin">Administrador</option>
                  <option value="medico">Médico</option>
                  <option value="posgradista">Posgradista</option>
                </select>
              </div>
              {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
              <button type="submit" className="btn btn-primary w-100">Crear usuario</button>
            </form>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="registro">
            <div className="table-responsive">
              <table className="table table-hover mb-0">
                <thead>
                  <tr>
                    <th scope="col">Usuario</th>
                    <th scope="col">Nombre completo</th>
                    <th scope="col">Cargo</th>
                    <th scope="col">ID</th>
                    <th scope="col" className="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {cargando ? (
                    <tr><td colSpan={5} className="text-center py-4 text-muted">Cargando…</td></tr>
                  ) : usuarios.map(u => (
                    <tr key={u.idPersonal}>
                      <td><span className="dato registro-nombre">{u.username}</span></td>
                      <td data-label="Nombre">{u.nombres} {u.apellidos}</td>
                      <td data-label="Cargo" ><span className={`badge ${u.cargo === 'admin' ? 'bg-primary' : 'bg-light'}`}>{CARGOS[u.cargo] ?? u.cargo}</span></td>
                      <td data-label="ID"><span className="dato text-muted">{u.idPersonal}</span></td>
                      <td>
                        <div className="acciones">
                          <button type="button" className="btn btn-light btn-sm" onClick={() => abrirRestablecer(u)}>
                            <KeyRound size={16} aria-hidden="true" /> Restablecer contraseña
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {restablecer && (
        <Dialogo titulo={`Restablecer contraseña de ${restablecer.username}`} onCerrar={() => setRestablecer(null)}>
            <form onSubmit={guardarClave}>
              <div className="modal-body">
                <p className="text-muted">Use esto cuando el usuario olvidó su contraseña. Después, pídale que la cambie desde "Cambiar contraseña".</p>
                <label htmlFor="clave-restablecida" className="form-label">Contraseña nueva</label>
                <input id="clave-restablecida" type="password" className="form-control" autoComplete="new-password"
                  value={claveNueva} onChange={e => setClaveNueva(e.target.value)} minLength={8} required autoFocus />
                <div className="form-text">Mínimo 8 caracteres.</div>
                {errorClave && <div className="alert alert-danger py-2 small mt-3 mb-0" role="alert">{errorClave}</div>}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light" onClick={() => setRestablecer(null)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={guardandoClave}>{guardandoClave ? 'Guardando…' : 'Restablecer'}</button>
              </div>
            </form>
        </Dialogo>
      )}
    </div>
  );
}
