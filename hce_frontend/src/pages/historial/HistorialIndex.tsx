import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderOpen, Search } from 'lucide-react';
import { idRutaPaciente, obtenerPacientes } from '../../services/dbPacienteService';
import type { Paciente } from '../../models/Paciente';

export default function HistorialIndex() {
    const navigate = useNavigate();
    const [pacientes, setPacientes] = useState<Paciente[]>([]);
    const [loading, setLoading] = useState(true);
    const [busqueda, setBusqueda] = useState("");

    useEffect(() => {
        const cargarDatos = async () => {
            setLoading(true);
            try {
                const lista = await obtenerPacientes();
                setPacientes(Array.isArray(lista) ? lista : []);
            } catch (error) {
                console.error("Error cargando pacientes:", error);
            } finally {
                setLoading(false);
            }
        };
        cargarDatos();
    }, []);

    const filtrados = pacientes.filter(p =>
        `${p.nombres} ${p.apellidos} ${p.cedula}`.toLowerCase().includes(busqueda.toLowerCase())
    );

    if (loading) {
        return (
            <div className="registro-vacio" role="status">
                <div className="spinner-border" aria-hidden="true"></div>
                <p>Cargando historiales…</p>
            </div>
        );
    }

    return (
        <div>
            <header className="page-header">
                <div>
                    <h1>Historiales clínicos</h1>
                    <p>Abra el expediente de un paciente para ver sus consultas.</p>
                </div>
                <div className="buscador">
                    <Search size={18} aria-hidden="true" />
                    <input
                        type="search"
                        className="form-control"
                        aria-label="Buscar paciente por nombre o cédula"
                        placeholder="Buscar paciente por nombre o cédula…"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                    />
                </div>
            </header>

            <div className="registro">
                <div className="table-responsive">
                    <table className="table table-hover align-middle">
                        <thead>
                            <tr>
                                <th scope="col">Paciente</th>
                                <th scope="col">Cédula</th>
                                <th scope="col">Consultas</th>
                                <th scope="col" className="text-end">Expediente</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtrados.length > 0 ? filtrados.map(p => (
                                <tr key={p.uuidOffline || p.cedula}>
                                    <td>
                                        <div className="d-flex align-items-center gap-3">
                                            <span className="iniciales" aria-hidden="true">{(p.nombres || '?').charAt(0)}{(p.apellidos || '?').charAt(0)}</span>
                                            <span className="registro-nombre">{p.apellidos || 'Sin apellido'} {p.nombres || 'Sin nombre'}</span>
                                        </div>
                                    </td>
                                    <td data-label="Cédula"><span className="dato">{p.cedula || 'Sin cédula'}</span></td>
                                    <td data-label="Consultas registradas"><span className="dato">{p.historiaClinica?.length || 0}</span></td>
                                    <td>
                                        <div className="acciones">
                                            <button type="button" className="btn btn-light btn-sm" onClick={() => navigate(`/historial-completo/${idRutaPaciente(p)}`)}>
                                                <FolderOpen size={16} aria-hidden="true" /> Ver historial
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan={4}>
                                        <div className="registro-vacio">
                                            <p className="m-0">No se encontraron pacientes.</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
