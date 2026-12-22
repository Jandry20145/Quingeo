import type { Dispatch, SetStateAction } from 'react';

type Antecedente = { tiene: boolean; descripcion: string; fecha: string };

export interface TabAntecedentesPersonalesProps {
    isAntBlocked: boolean;
    enfermedadesCronicas: Record<string, boolean>;
    setEnfermedadesCronicas: Dispatch<SetStateAction<Record<string, boolean>>>;
    hospitalizaciones: Antecedente;
    setHospitalizaciones: Dispatch<SetStateAction<Antecedente>>;
    cirugias: Antecedente;
    setCirugias: Dispatch<SetStateAction<Antecedente>>;
    alergias: { tiene: boolean; descripcion: string };
    setAlergias: Dispatch<SetStateAction<{ tiene: boolean; descripcion: string }>>;
    familiares: Record<string, boolean>;
    setFamiliares: Dispatch<SetStateAction<Record<string, boolean>>>;
    descripcionCronicas: string;
    setDescripcionCronicas: (valor: string) => void;
    descripcionOtrasCronicas: string;
    setDescripcionOtrasCronicas: (valor: string) => void;
}

export const TabAntecedentesPersonales = ({ 
    isAntBlocked, enfermedadesCronicas, setEnfermedadesCronicas, 
    hospitalizaciones, setHospitalizaciones,
    cirugias, setCirugias,
    alergias, setAlergias,
    familiares, setFamiliares,
    descripcionCronicas, setDescripcionCronicas,
    descripcionOtrasCronicas, setDescripcionOtrasCronicas
}: TabAntecedentesPersonalesProps) => {

    // Obtener fecha actual en formato YYYY-MM-DD para el max del input date
    const today = new Date().toISOString().split('T')[0];

    const handleFamiliaresChange = (key: string) => {
        // Si selecciona 'Ninguna', desmarcamos el resto
        if (key === 'Ninguna') {
            const resetFamiliares = Object.keys(familiares).reduce<Record<string, boolean>>((acc, curr) => {
                acc[curr] = curr === 'Ninguna' ? !familiares['Ninguna'] : false;
                return acc;
            }, {});
            setFamiliares(resetFamiliares);
        } else {
            // Si selecciona cualquier otra, desmarcamos 'Ninguna'
            setFamiliares({
                ...familiares,
                [key]: !familiares[key],
                Ninguna: false
            });
        }
    };

    return (
        <div className="container-fluid p-2">
            <h3 className="h6 titulo-seccion">Antecedentes patológicos personales</h3>
            
            {/* Enfermedades Crónicas */}
            <div className="mb-4">
                <div className="fw-bold small d-block mb-2 text-secondary">Enfermedades crónicas</div>
                <div className="d-flex gap-3 flex-wrap">
                    {Object.keys(enfermedadesCronicas).map(k => (
                        <div className="form-check" key={k}>
                            <input id={`personal-1-${k}`.replace(/\s/g, '-')} type="checkbox" className="form-check-input" 
                                disabled={isAntBlocked} 
                                checked={enfermedadesCronicas[k]} 
                                onChange={() => setEnfermedadesCronicas({...enfermedadesCronicas, [k]: !enfermedadesCronicas[k]})} />
                            <label htmlFor={`personal-1-${k}`.replace(/\s/g, '-')} className="form-check-label small">{k}</label>
                        </div>
                    ))}
                </div>
                {enfermedadesCronicas['Otros'] && (
                    <div className="mt-2">
                        <textarea className="form-control form-control-sm" rows={2} disabled={isAntBlocked}
                            placeholder="Describa la otra enfermedad crónica..." 
                            value={descripcionOtrasCronicas} 
                            onChange={e => setDescripcionOtrasCronicas(e.target.value)} />
                    </div>
                )}
            </div>

            {/* Hospitalizaciones, Cirugías y Alergias - Grid Responsivo */}
            <div className="row g-4 mb-4">
                {/* Hospitalizaciones */}
                <div className="col-12 col-md-4 col-xl-12">
                    <div className="form-check form-switch mb-2">
                        <input id="personal-2-hospitalizaciones" className="form-check-input" type="checkbox" checked={hospitalizaciones.tiene} 
                            disabled={isAntBlocked} onChange={e => setHospitalizaciones({...hospitalizaciones, tiene: e.target.checked})} />
                        <label htmlFor="personal-2-hospitalizaciones" className="form-label">Hospitalizaciones</label>
                    </div>
                    {hospitalizaciones.tiene && (
                        <div className="mt-2">
                            <label htmlFor="personal-3-causa" className="form-label">Causa:</label>
                            <textarea id="personal-3-causa" className="form-control form-control-sm mb-2" placeholder="Describa la causa" 
                                value={hospitalizaciones.descripcion} onChange={e => setHospitalizaciones({...hospitalizaciones, descripcion: e.target.value})} />
                            <label htmlFor="personal-4-fecha" className="form-label">Fecha:</label>
                            <input id="personal-4-fecha" type="date" className="form-control form-control-sm" max={today}
                                value={hospitalizaciones.fecha || ''} onChange={e => setHospitalizaciones({...hospitalizaciones, fecha: e.target.value})} />
                        </div>
                    )}
                </div>

                {/* Cirugías */}
                <div className="col-12 col-md-4 col-xl-12">
                    <div className="form-check form-switch mb-2">
                        <input id="personal-5-cirugias-previas" className="form-check-input" type="checkbox" checked={cirugias.tiene} 
                            disabled={isAntBlocked} onChange={e => setCirugias({...cirugias, tiene: e.target.checked})} />
                        <label htmlFor="personal-5-cirugias-previas" className="form-label">Cirugías previas</label>
                    </div>
                    {cirugias.tiene && (
                        <div className="mt-2">
                            <label htmlFor="personal-6-tipo-de-cirugia" className="form-label">Tipo de Cirugía:</label>
                            <textarea id="personal-6-tipo-de-cirugia" className="form-control form-control-sm mb-2" placeholder="Ej: Apendicectomía" 
                                value={cirugias.descripcion} onChange={e => setCirugias({...cirugias, descripcion: e.target.value})} />
                            <label htmlFor="personal-7-fecha" className="form-label">Fecha:</label>
                            <input id="personal-7-fecha" type="date" className="form-control form-control-sm" max={today}
                                value={cirugias.fecha || ''} onChange={e => setCirugias({...cirugias, fecha: e.target.value})} />
                        </div>
                    )}
                </div>

                {/* Alergias */}
                <div className="col-12 col-md-4 col-xl-12">
                    <div className="form-check form-switch mb-2">
                        <input id="personal-8-alergias" className="form-check-input" type="checkbox" checked={alergias.tiene} 
                            disabled={isAntBlocked} onChange={e => setAlergias({...alergias, tiene: e.target.checked})} />
                        <label htmlFor="personal-8-alergias" className="form-label">Alergias</label>
                    </div>
                    {alergias.tiene && (
                        <div className="mt-2">
                            <label htmlFor="personal-9-tipo-alimento-farmaco" className="form-label">Alimento o fármaco</label>
                            <textarea id="personal-9-tipo-alimento-farmaco" className="form-control form-control-sm" 
                                placeholder="Ej: Penicilina, Mariscos..." 
                                value={alergias.descripcion} 
                                onChange={e => setAlergias({...alergias, descripcion: e.target.value})} />
                        </div>
                    )}
                </div>
            </div>

            {/* Antecedentes Familiares */}
            <h3 className="h6 titulo-seccion">Antecedentes familiares (primer grado)</h3>
            <div className="d-flex gap-3 flex-wrap mb-3">
                {['HTA', 'Diabetes', 'Cáncer', 'Enfermedades Genéticas', 'Ninguna', 'Otros'].map(f => (
                    <div className="form-check" key={f}>
                        <input type="checkbox" className="form-check-input" 
                            disabled={isAntBlocked} 
                            id={`fam-${f}`}
                            checked={familiares[f] || false} 
                            onChange={() => handleFamiliaresChange(f)} />
                        <label className="form-check-label small" htmlFor={`fam-${f}`}>{f}</label>
                    </div>
                ))}
            </div>

            {/* Input especial para "Otros" (Estilo Diagnóstico) */}
            {familiares['Otros'] && (
                <div className="row g-2 mb-3">
                    <div className="col-4 col-md-2">
                        <input type="text" className="form-control form-control-sm" placeholder="CIE-10" disabled={isAntBlocked} />
                    </div>
                    <div className="col-8 col-md-10">
                        <input type="text" className="form-control form-control-sm" placeholder="Especifique otra enfermedad familiar" disabled={isAntBlocked} />
                    </div>
                </div>
            )}

            <textarea className="form-control w-100 mt-2" 
                disabled={isAntBlocked} rows={2} 
                placeholder="Otras observaciones familiares detalladas..." 
                value={descripcionCronicas} 
                onChange={e => setDescripcionCronicas(e.target.value)} 
            />
        </div>
    );
};
