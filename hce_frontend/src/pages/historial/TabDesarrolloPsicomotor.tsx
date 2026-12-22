import type { Dispatch, SetStateAction } from 'react';

export interface Desarrollo { sostenCefalico: string; sedestacion: string; deambulacion: string; lenguaje: string; desconoce: boolean }
export interface Alimentacion {
    lactancia: { checked: boolean; duracion: string };
    formula: { checked: boolean; tipo: string };
    ablactacion: { checked: boolean; edadInicio: string };
}

export interface TabDesarrolloPsicomotorProps {
    isAntBlocked: boolean;
    desarrollo: Desarrollo;
    setDesarrollo: Dispatch<SetStateAction<Desarrollo>>;
    alimentacion: Alimentacion;
    setAlimentacion: Dispatch<SetStateAction<Alimentacion>>;
}

export const TabDesarrolloPsicomotor = ({ isAntBlocked, desarrollo, setDesarrollo, alimentacion, setAlimentacion }: TabDesarrolloPsicomotorProps) => (
    <div className="row g-3 w-100 m-0 p-2">
        <div className="col-12 border-bottom pb-2 mb-2">
            <h3 className="h6 titulo-seccion">
                Desarrollo Psicomotor
                <div className="form-check">
                    <input id="desarrollo-1-padre-desconoce-no-recue" className="form-check-input" type="checkbox" checked={desarrollo.desconoce} onChange={e => setDesarrollo({...desarrollo, desconoce: e.target.checked})} />
                    <label htmlFor="desarrollo-1-padre-desconoce-no-recue" className="form-check-label small text-muted">Padre desconoce/no recuerda</label>
                </div>
            </h3>
        </div>
        
        {!desarrollo.desconoce && (
            <>
                <div className="col-md-3"><label htmlFor="desarrollo-2-sosten-cefalico-meses" className="form-label">Sostén Cefálico (meses)</label><input id="desarrollo-2-sosten-cefalico-meses" type="number" className="form-control" disabled={isAntBlocked} value={desarrollo.sostenCefalico} onChange={e=>setDesarrollo({...desarrollo, sostenCefalico:e.target.value})} /></div>
                <div className="col-md-3"><label htmlFor="desarrollo-3-sedestacion-meses" className="form-label">Sedestación (meses)</label><input id="desarrollo-3-sedestacion-meses" type="number" className="form-control" disabled={isAntBlocked} value={desarrollo.sedestacion} onChange={e=>setDesarrollo({...desarrollo, sedestacion:e.target.value})} /></div>
                <div className="col-md-3"><label htmlFor="desarrollo-4-deambulacion-meses" className="form-label">Deambulación (meses)</label><input id="desarrollo-4-deambulacion-meses" type="number" className="form-control" disabled={isAntBlocked} value={desarrollo.deambulacion} onChange={e=>setDesarrollo({...desarrollo, deambulacion:e.target.value})} /></div>
                <div className="col-md-3"><label htmlFor="desarrollo-5-lenguaje-meses" className="form-label">Lenguaje (meses)</label><input id="desarrollo-5-lenguaje-meses" type="number" className="form-control" disabled={isAntBlocked} value={desarrollo.lenguaje} onChange={e=>setDesarrollo({...desarrollo, lenguaje:e.target.value})} /></div>
            </>
        )}

        <div className="col-12 mt-4"><h3 className="h6 titulo-seccion">Alimentación</h3>
            <div className="row g-3">
                <div className="col-md-4">
                    <label htmlFor="desarrollo-lactancia" className="form-label">Lactancia materna exclusiva</label>
                    <div className="input-group input-group-sm">
                        <span className="input-group-text">Duración</span>
                        <input id="desarrollo-lactancia" type="text" className="form-control" placeholder="Meses" value={alimentacion.lactancia.duracion} onChange={e => setAlimentacion({...alimentacion, lactancia: {...alimentacion.lactancia, duracion: e.target.value}})} />
                    </div>
                </div>
                <div className="col-md-4">
                    <label htmlFor="desarrollo-7-formula" className="form-label">Fórmula</label>
                    <input id="desarrollo-7-formula" type="text" className="form-control form-control-sm" placeholder="Tipo de fórmula" value={alimentacion.formula.tipo} onChange={e => setAlimentacion({...alimentacion, formula: {...alimentacion.formula, tipo: e.target.value}})} />
                </div>
                <div className="col-md-4">
                    <label htmlFor="desarrollo-8-ablactacion" className="form-label">Ablactación</label>
                    <input id="desarrollo-8-ablactacion" type="text" className="form-control form-control-sm" placeholder="Edad de inicio" value={alimentacion.ablactacion.edadInicio} onChange={e => setAlimentacion({...alimentacion, ablactacion: {...alimentacion.ablactacion, edadInicio: e.target.value}})} />
                </div>
            </div>
        </div>
    </div>
);
