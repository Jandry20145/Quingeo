import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, Printer } from "lucide-react";
import { buscarPacientePorCedula } from "../../services/dbPacienteService";
import type { Consulta, Diagnostico } from "../../models/Consulta";
import type { Paciente } from "../../models/Paciente";
import { edadTexto, fechaHoy } from "../../utils/fecha.utils";

export default function VerHistorialCompleto() {
    const { cedula } = useParams();
    const navigate = useNavigate();
    const [paciente, setPaciente] = useState<Paciente | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const cargarDatos = async () => {
            if (!cedula) return;
            setLoading(true);
            try {
                const encontrado = await buscarPacientePorCedula(cedula);
                if (encontrado) setPaciente(encontrado);
            } catch (error) {
                console.error("Error cargando datos:", error);
            } finally {
                setLoading(false);
            }
        };
        cargarDatos();
    }, [cedula]);


    if (loading) {
        return (
            <div className="registro-vacio" role="status">
                <div className="spinner-border" aria-hidden="true"></div>
                <p>Cargando expediente…</p>
            </div>
        );
    }

    if (!cedula || !paciente) {
        return (
            <div className="registro-vacio">
                <h1 className="h4">Paciente no encontrado</h1>
                <p>No hay un paciente con esa cédula en este equipo.</p>
                <button type="button" className="btn btn-light" onClick={() => navigate('/historial-clinico')}>Volver al índice</button>
            </div>
        );
    }

    const formatearEdad = (edad: Paciente['edad']) => {
        if (!edad) return "No registrada";
        if (typeof edad === 'object') {
            return `${edad.años || 0} años, ${edad.meses || 0} meses`;
        }
        return edad;
    };

    const historialOrdenado = paciente.historiaClinica
        ? [...paciente.historiaClinica].reverse()
        : [];

    const obtenerDiagnosticos = (consulta: Consulta) => {
        const diagnosticos: Array<Partial<Diagnostico>> = [];
        if (consulta.diagnostico?.principal?.descripcion) {
            diagnosticos.push(consulta.diagnostico.principal);
        }
        if (Array.isArray(consulta.diagnostico?.secundarios)) {
            diagnosticos.push(...consulta.diagnostico.secundarios.filter(Boolean));
        }
        return diagnosticos;
    };

    const obtenerPlan = (consulta: Consulta) => {
        const planFarmacologico = consulta.diagnostico?.plan?.farmacologico?.esquema;
        const planNoFarmacologico = consulta.diagnostico?.plan?.noFarmacologico?.otros;
        return [planFarmacologico, planNoFarmacologico].filter(Boolean).join(' | ') || "No registrado";
    };

    // --- NUEVO: Obtener fecha de creación (si no existe en el objeto, usamos una por defecto o la actual) ---
    const fechaCreacion = paciente.fechaCreacion || fechaHoy();

    return (
        <div className="expediente">
            <header className="page-header">
                <div>
                    <button type="button" className="btn btn-link btn-sm mb-2" onClick={() => navigate('/historial-clinico')}>
                        <ArrowLeft size={16} aria-hidden="true" /> Volver
                    </button>
                    <h1>{paciente.nombres || 'Sin nombre'} {paciente.apellidos || 'Sin apellido'}</h1>
                    <p>Expediente clínico</p>
                </div>
                <div className="page-header-actions">
                    <button type="button" className="btn btn-light" onClick={() => window.print()}>
                        <Printer size={18} aria-hidden="true" /> Imprimir historial
                    </button>
                    <button type="button" className="btn btn-primary" onClick={() => navigate(`/historial/${cedula}`)}>
                        <Plus size={18} aria-hidden="true" /> Nueva consulta
                    </button>
                </div>
            </header>

            {/* Datos de filiación y registro */}
            <dl className="ficha">
                <div><dt>Cédula de identidad</dt><dd className="dato">{paciente.cedula}</dd></div>
                <div><dt>Fecha de nacimiento</dt><dd className="dato">{paciente.fechaNacimiento || "No registrada"}</dd></div>
                <div><dt>Edad</dt><dd>{edadTexto(paciente.fechaNacimiento) || formatearEdad(paciente.edad)}</dd></div>
                <div><dt>Sexo y sangre</dt><dd>{paciente.sexo || '—'}{paciente.tipoSangre ? `, ${paciente.tipoSangre}` : ''}</dd></div>
                <div><dt>Ubicación</dt><dd>{[paciente.canton, paciente.provincia].filter(Boolean).join(', ') || 'No registrada'}</dd></div>
                <div><dt>Fecha de creación de la ficha</dt><dd className="dato">{fechaCreacion}</dd></div>
            </dl>

            {/* Historial de consultas realizadas */}
            <h2 className="section-title">Historial de consultas realizadas</h2>

            {historialOrdenado.length > 0 ? (
                <ol className="linea-tiempo">
                    {historialOrdenado.map((consulta, index) => (
                        <li key={consulta.id || index} className="linea-tiempo-item">
                            <div className="linea-tiempo-fecha">
                                <span className="dato">{consulta.fecha}</span>
                                <span className="dato text-muted">{consulta.hora}</span>
                                <span className="badge bg-success">{consulta.estado || 'Finalizada'}</span>
                            </div>
                            <article className="linea-tiempo-consulta">
                                <h3>{consulta.motivo}</h3>
                                <dl>
                                    <dt>Diagnóstico</dt>
                                    <dd>
                                        {obtenerDiagnosticos(consulta).length > 0 ? (
                                            obtenerDiagnosticos(consulta).map((d, i) => (
                                                <span key={i} className="diagnostico">{d.descripcion} {d.cie10 ? `(${d.cie10})` : ''}</span>
                                            ))
                                        ) : <span className="text-muted">Sin diagnóstico CIE-10</span>}
                                        {consulta.diagnostico?.impresion && <div className="small text-muted mt-1">{consulta.diagnostico?.impresion}</div>}
                                    </dd>
                                    <dt>Tratamiento</dt>
                                    <dd>{consulta.planTratamiento?.receta || obtenerPlan(consulta)}</dd>
                                    <dt>Exámenes y evolución</dt>
                                    <dd className="text-muted">{consulta.examenFisico?.evolucion || consulta.estudiosSolicitados || "Sin observaciones."}</dd>
                                </dl>
                            </article>
                        </li>
                    ))}
                </ol>
            ) : (
                <div className="registro registro-vacio">
                    <h3 className="h5">No hay historial registrado.</h3>
                    <p>Este paciente aún no tiene consultas médicas realizadas.</p>
                    <button type="button" className="btn btn-primary" onClick={() => navigate(`/historial/${cedula}`)}>Crear primera consulta</button>
                </div>
            )}
        </div>
    );
}
