import { useState, useEffect } from 'react';

interface Usuario {
  idPersonal: number;
  username: string;
  nombres: string;
  apellidos: string;
  cargo: string;
}

export default function AdminUsuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  
  const [nuevoUsuario, setNuevoUsuario] = useState({
    username: '',
    password: '',
    nombres: '',
    apellidos: '',
    cargo: 'medico'
  });

  const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

  const cargarUsuarios = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/usuarios`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Error al cargar usuarios');
      const data = await response.json();
      setUsuarios(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarUsuarios();
  }, []);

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

      alert('Usuario creado con éxito');
      setNuevoUsuario({ username: '', password: '', nombres: '', apellidos: '', cargo: 'medico' });
      cargarUsuarios();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Gestión de usuarios</h1>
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
                <label className="form-label">Usuario</label>
                <input type="text" className="form-control" value={nuevoUsuario.username} onChange={e => setNuevoUsuario({...nuevoUsuario, username: e.target.value})} required />
              </div>
              <div className="mb-3">
                <label className="form-label">Contraseña</label>
                <input type="password" className="form-control" value={nuevoUsuario.password} onChange={e => setNuevoUsuario({...nuevoUsuario, password: e.target.value})} required />
              </div>
              <div className="mb-3">
                <label className="form-label">Nombres</label>
                <input type="text" className="form-control" value={nuevoUsuario.nombres} onChange={e => setNuevoUsuario({...nuevoUsuario, nombres: e.target.value})} required />
              </div>
              <div className="mb-3">
                <label className="form-label">Apellidos</label>
                <input type="text" className="form-control" value={nuevoUsuario.apellidos} onChange={e => setNuevoUsuario({...nuevoUsuario, apellidos: e.target.value})} required />
              </div>
              <div className="mb-3">
                <label className="form-label">Cargo</label>
                <select className="form-select" value={nuevoUsuario.cargo} onChange={e => setNuevoUsuario({...nuevoUsuario, cargo: e.target.value})}>
                  <option value="admin">Administrador</option>
                  <option value="medico">Médico</option>
                  <option value="posgradista">Posgradista</option>
                </select>
              </div>
              {error && <div className="alert alert-danger py-2 small">{error}</div>}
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
                  </tr>
                </thead>
                <tbody>
                  {cargando ? (
                    <tr><td colSpan={4} className="text-center py-4 text-muted">Cargando…</td></tr>
                  ) : usuarios.map(u => (
                    <tr key={u.idPersonal}>
                      <td><span className="dato registro-nombre">{u.username}</span></td>
                      <td data-label="Nombre">{u.nombres} {u.apellidos}</td>
                      <td data-label="Cargo" className="text-capitalize"><span className={`badge ${u.cargo === 'admin' ? 'bg-primary' : 'bg-light'}`}>{u.cargo}</span></td>
                      <td data-label="ID"><span className="dato text-muted">{u.idPersonal}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
