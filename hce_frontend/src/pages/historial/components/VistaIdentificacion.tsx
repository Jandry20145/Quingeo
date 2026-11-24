import type { Paciente } from '../../../models/Paciente';

export const VistaIdentificacion = ({ cedula, paciente }: { cedula?: string; paciente: Paciente | null }) => (
    <div className="card mb-4">
        <div className="card-body p-4">
            <h2 className="h5 mb-3 pb-2 border-bottom">Expediente clínico</h2>
            <div className="row g-3 px-2">
                <div className="col-md-3">
                    <span className="text-muted small">Cédula</span><br/>
                    <span className="dato text-dark">{cedula}</span>
                </div>
                <div className="col-md-3">
                    <span className="text-muted small">Nombres</span><br/>
                    <span className="fw-medium text-dark">{paciente?.nombres || "—"}</span>
                </div>
                <div className="col-md-3">
                    <span className="text-muted small">Apellidos</span><br/>
                    <span className="fw-medium text-dark">{paciente?.apellidos || "—"}</span>
                </div>
                <div className="col-md-3">
                    <span className="text-muted small">Fecha de nacimiento</span><br/>
                    <span className="dato text-dark">{paciente?.fechaNacimiento || "—"}</span>
                </div>
            </div>
        </div>
    </div>
);
