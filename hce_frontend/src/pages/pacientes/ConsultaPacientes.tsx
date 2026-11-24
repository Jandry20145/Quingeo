import React, { useEffect, useState } from "react";

import { useNavigate } from "react-router-dom";
import { CloudCheck, CloudUpload, FileText, History, Pencil, Plus, Search, X } from "lucide-react";
import { idRutaPaciente, obtenerPacientes } from "../../services/dbPacienteService";
import type { Paciente } from "../../models/Paciente";

export default function ConsultaPacientes() {
  const navigate = useNavigate();
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [pacienteConsultas, setPacienteConsultas] = useState<Paciente | null>(null);

  useEffect(() => {
    const cargarPacientes = async () => {
      try {
        const lista = await obtenerPacientes();
        setPacientes(Array.isArray(lista) ? lista : []);
      } catch (error) {
        console.error("Error cargando pacientes:", error);
      }
    };
    cargarPacientes();
  }, []);

  const pacientesFiltrados = pacientes.filter((p: Paciente) =>
    `${p.nombres} ${p.apellidos} ${p.cedula}`.toLowerCase().includes(busqueda.toLowerCase())
  );

  // Iniciales neutras en lugar de un ícono de color por sexo.
  const iniciales = (p: Paciente) =>
    `${(p.apellidos || '').trim().charAt(0)}${(p.nombres || '').trim().charAt(0)}`.toUpperCase() || '·';

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Gestión de pacientes</h1>
          <p>Consulte, edite y cree nuevas historias clínicas.</p>
        </div>
        <div className="buscador">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            className="form-control"
            aria-label="Buscar por cédula o nombre"
            placeholder="Buscar por cédula o nombre…"
            value={busqueda}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setBusqueda(e.target.value)}
          />
          {busqueda && (
            <button type="button" className="btn btn-link btn-sm position-absolute top-50 end-0 translate-middle-y me-2" aria-label="Limpiar búsqueda" onClick={() => setBusqueda("")}>
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      <div className="registro">
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead>
              <tr>
                <th scope="col">Paciente</th>
                <th scope="col">Cédula</th>
                <th scope="col">Fecha de nacimiento</th>
                <th scope="col">Estado</th>
                <th scope="col" className="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {pacientesFiltrados.length > 0 ? (
                pacientesFiltrados.map((p: Paciente) => (
                  <tr key={p.uuidOffline || p.cedula}>
                    <td>
                      <div className="d-flex align-items-center gap-3">
                        <span className="iniciales" aria-hidden="true">{iniciales(p)}</span>
                        <div>
                          <div className="registro-nombre">{p.apellidos} {p.nombres}</div>
                          <div className="registro-meta">{p.sexo || 'No especificado'}</div>
                        </div>
                      </div>
                    </td>
                    <td data-label="Cédula"><span className="dato">{p.cedula || 'Sin cédula'}</span></td>
                    <td data-label="Nacimiento"><span className="dato">{p.fechaNacimiento}</span></td>
                    <td>
                      {p.idPaciente ? (
                        <span className="estado estado--ok"><CloudCheck size={16} aria-hidden="true" /> Sincronizado</span>
                      ) : (
                        <span className="estado estado--pendiente"><CloudUpload size={16} aria-hidden="true" /> Pendiente</span>
                      )}
                    </td>
                    <td>
                      <div className="acciones">
                        <button
                          type="button"
                          className="btn btn-light btn-sm"
                          title="Nueva consulta"
                          onClick={() => navigate(`/historial/${idRutaPaciente(p)}`)}
                        >
                          <Plus size={16} aria-hidden="true" /> Nueva consulta
                        </button>
                        <button
                          type="button"
                          className="btn btn-light btn-sm"
                          title="Historial de consultas"
                          aria-label={`Historial de consultas de ${p.nombres}`}
                          onClick={() => setPacienteConsultas(p)}
                        >
                          <History size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-light btn-sm"
                          title="Ver reporte completo"
                          aria-label={`Ver reporte completo de ${p.nombres}`}
                          onClick={() => navigate(`/reporte-hce/${idRutaPaciente(p)}`)}
                        >
                          <FileText size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-light btn-sm"
                          title="Editar datos del paciente"
                          aria-label={`Editar datos de ${p.nombres}`}
                          onClick={() => navigate(`/pacientes/actualizar/${p.uuidOffline}`)}
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5}>
                    <div className="registro-vacio">
                      <h2 className="h5">No se encontraron pacientes</h2>
                      <p>Intente con otro número de cédula o nombre.</p>
                      <button type="button" className="btn btn-primary" onClick={() => navigate('/pacientes/registro')}>
                        Registrar nuevo
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Consultas del paciente */}
      {pacienteConsultas && (
        <div className="modal show d-block modal-hce" role="dialog" aria-modal="true" aria-labelledby="titulo-consultas">
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header">
                <h2 className="modal-title h5" id="titulo-consultas">Historial: {pacienteConsultas.nombres}</h2>
                <button type="button" className="btn-close" aria-label="Cerrar" onClick={() => setPacienteConsultas(null)}></button>
              </div>
              <div className="modal-body p-0">
                {(pacienteConsultas.historiaClinica?.length ?? 0) > 0 ? (
                  <ul className="list-group list-group-flush">
                    {(pacienteConsultas.historiaClinica ?? []).slice().reverse().map((c, i) => (
                      <li key={c.id || i} className="list-group-item px-4 py-3">
                        <div className="d-flex justify-content-between align-items-start gap-3">
                          <div className="min-w-0">
                            <div className="registro-meta"><span className="dato">{c.fecha}</span> <span className="dato">{c.hora}</span></div>
                            <div className="registro-nombre mt-1">{c.motivo || "Consulta general"}</div>
                            <p className="mb-0 small text-muted text-truncate">
                              Diagnóstico: {c.diagnostico?.principal?.descripcion || "Sin diagnóstico registrado"}
                            </p>
                          </div>
                          <button
                            type="button"
                            className="btn btn-light btn-sm"
                            onClick={() => navigate(`/historial/${idRutaPaciente(pacienteConsultas)}`, { state: { consultaAEditar: c } })}
                          >
                            <Pencil size={16} aria-hidden="true" /> Editar
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="registro-vacio">
                    <p>Aún no hay consultas para este paciente.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
