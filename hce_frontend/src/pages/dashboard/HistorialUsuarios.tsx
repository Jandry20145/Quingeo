import { useState, useEffect } from "react";
import { API_BASE_URL, getUsuarioActual, handleUnauthorized, nombreVisible } from "../../services/authSession";

interface Actividad {
  id: number;
  usuarioNombre: string;
  accion: string;
  pacienteNombre: string;
  fechaHora: string;
}

export default function HistorialUsuarios() {
  const [logs, setLogs] = useState<Actividad[]>([]);
  const [aviso, setAviso] = useState('');
  const nombreUsuario = nombreVisible(getUsuarioActual());

  useEffect(() => {
    let activo = true;
    // La actividad se lee del servidor: es la misma para todos los equipos.
    fetch(`${API_BASE_URL}/auth/historial`, { credentials: 'include' })
      .then(async response => {
        if (response.status === 401 || response.status === 403) {
          handleUnauthorized();
          return;
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (activo) setLogs(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (activo) setAviso('No se pudo consultar la actividad. Se necesita conexión con el servidor.');
      });
    return () => { activo = false; };
  }, []);

  const formatearFecha = (fecha?: string) => {
    if (!fecha) return "—";
    try {
      return new Date(fecha).toLocaleString();
    } catch {
      return "—";
    }
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Historial de actividad</h1>
          <p>Profesional: {nombreUsuario}</p>
        </div>
      </header>

      <div className="registro">
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead>
              <tr>
                <th scope="col">Usuario</th>
                <th scope="col">Acción</th>
                <th scope="col">Paciente</th>
                <th scope="col">Fecha y hora</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={4}>
                    <div className="registro-vacio"><p className="m-0">{aviso || 'No hay actividad registrada'}</p></div>
                  </td>
                </tr>
              ) : (
                logs.map(log => (
                  <tr key={log.id}>
                    <td className="registro-nombre">{log.usuarioNombre || "Desconocido"}</td>
                    <td data-label="Acción"><span className="badge bg-light">{log.accion || "—"}</span></td>
                    <td data-label="Paciente">{log.pacienteNombre || "—"}</td>
                    <td data-label="Fecha"><span className="dato text-muted">{formatearFecha(log.fechaHora)}</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
