import React, { useEffect, useState } from "react";

import { useNavigate } from "react-router-dom";
import { CloudCheck, CloudUpload, FileText, History, Pencil, Plus, Search, TriangleAlert, UserPlus, X } from "lucide-react";
import { idRutaPaciente, obtenerPacientes } from "../../services/dbPacienteService";
import { Dialogo } from "../../components/Dialogo";
import { DEMO } from "../../config/demo";
import { alergiasDe } from "../../utils/panel.utils";
import { edadTexto } from "../../utils/fecha.utils";
import { contieneTexto } from "../../utils/nombres.utils";
import type { Paciente } from "../../models/Paciente";

export default function ConsultaPacientes() {
  const navigate = useNavigate();
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [pacienteConsultas, setPacienteConsultas] = useState<Paciente | null>(null);

  useEffect(() => {
    const cargarPacientes = async () => {
      try {
        const lista = await obtenerPacientes();
        setPacientes(Array.isArray(lista) ? lista : []);
      } catch (error) {
        console.error("Error cargando pacientes:", error);
      } finally {
        setCargando(false);
      }
    };
    cargarPacientes();
  }, []);

  const pacientesFiltrados = pacientes.filter((p: Paciente) =>
    contieneTexto(`${p.nombres} ${p.apellidos} ${p.nombres} ${p.cedula}`, busqueda)
  );

  // Iniciales neutras en lugar de un ícono de color por sexo.
  const iniciales = (p: Paciente) =>
    `${(p.nombres || '').trim().charAt(0)}${(p.apellidos || '').trim().charAt(0)}`.toUpperCase() || '?';

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Pacientes</h1>
          <p>Busque a un paciente para atenderlo o revisar su historia.</p>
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
            <button type="button" className="btn btn-link btn-sm btn-icono position-absolute top-50 end-0 translate-middle-y me-1" aria-label="Limpiar búsqueda" onClick={() => setBusqueda("")}>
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
                <th scope="col">Edad</th>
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
                          <div className="registro-nombre">{p.nombres} {p.apellidos}</div>
                          <div className="registro-meta">{p.sexo || 'Sexo sin especificar'}</div>
                          {alergiasDe(p) && <div className="registro-alergia"><TriangleAlert size={14} aria-hidden="true" /> {alergiasDe(p)?.descripcion || 'Tiene alergias'}</div>}
                        </div>
                      </div>
                    </td>
                    <td data-label="Cédula"><span className="dato">{p.cedula || 'Sin cédula'}</span></td>
                    <td data-label="Edad"><span className="dato">{edadTexto(p.fechaNacimiento) || 'Sin fecha'}</span></td>
                    <td>
                      {p.idPaciente ? (
                        <span className="estado estado--ok"><CloudCheck size={16} aria-hidden="true" /> {DEMO ? 'Guardado' : 'Sincronizado'}</span>
                      ) : (
                        <span className="estado estado--pendiente"><CloudUpload size={16} aria-hidden="true" /> Por subir</span>
                      )}
                    </td>
                    <td>
                      <div className="acciones">
                        <button
                          type="button"
                          className="btn btn-light btn-sm"
                          aria-label={`Nueva consulta de ${p.nombres}`}
                          onClick={() => navigate(`/historial/${idRutaPaciente(p)}`)}
                        >
                          <Plus size={16} aria-hidden="true" /> Nueva consulta
                        </button>
                        <button
                          type="button"
                          className="btn btn-light btn-sm btn-icono"
                          title="Historial de consultas"
                          aria-label={`Historial de consultas de ${p.nombres}`}
                          onClick={() => setPacienteConsultas(p)}
                        >
                          <History size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-light btn-sm btn-icono"
                          title="Ver reporte completo"
                          aria-label={`Ver reporte completo de ${p.nombres}`}
                          onClick={() => navigate(`/reporte-hce/${idRutaPaciente(p)}`)}
                        >
                          <FileText size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-light btn-sm btn-icono"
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
                    {cargando ? <p className="registro-vacio" role="status">Cargando pacientes…</p> : (
                      <div className="registro-vacio">
                        <h2 className="h5">{busqueda ? `Nadie coincide con «${busqueda}»` : 'Todavía no hay pacientes'}</h2>
                        <p>{busqueda ? 'Pruebe con otro nombre o número de cédula.' : 'Registre al primero para empezar su historia clínica.'}</p>
                        {busqueda
                          ? <button type="button" className="btn btn-light" onClick={() => setBusqueda("")}>Ver todos</button>
                          : <button type="button" className="btn btn-primary" onClick={() => navigate('/pacientes/registro')}><UserPlus size={18} aria-hidden="true" /> Registrar paciente</button>}
                      </div>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Consultas del paciente */}
      {pacienteConsultas && (
        <Dialogo titulo={`Consultas de ${pacienteConsultas.nombres}`} ancho="amplio" onCerrar={() => setPacienteConsultas(null)}>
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
        </Dialogo>
      )}
    </div>
  );
}
