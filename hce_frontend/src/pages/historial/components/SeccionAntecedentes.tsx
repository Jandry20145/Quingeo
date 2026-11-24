import type { ComponentProps } from 'react';
import { Lock, LockOpen } from 'lucide-react';
import { TabAntecedentesPerinatales } from '../TabAntecedentesPerinatales';
import { TabAntecedentesPersonales, type TabAntecedentesPersonalesProps } from '../TabAntecedentesPersonales';
import { TabInmunizaciones, type TabInmunizacionesProps } from '../TabInmunizaciones';
import { TabDesarrolloPsicomotor, type TabDesarrolloPsicomotorProps } from '../TabDesarrolloPsicomotor';

type SinBloqueo<T> = Omit<T, 'isAntBlocked'>;

interface Props {
    bloquear: boolean;
    setBloquear: (valor: boolean) => void;
    perinatales: SinBloqueo<ComponentProps<typeof TabAntecedentesPerinatales>>;
    personales: SinBloqueo<TabAntecedentesPersonalesProps>;
    inmunizaciones: SinBloqueo<TabInmunizacionesProps>;
    desarrollo: SinBloqueo<TabDesarrolloPsicomotorProps>;
}

export const SeccionAntecedentes = ({ bloquear, setBloquear, perinatales, personales, inmunizaciones, desarrollo }: Props) => (
    <div className="card mb-4 border-0 shadow-sm">
        <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center">
            <h2 className="h5 m-0">Historial de antecedentes</h2>
            <button type="button" className="btn btn-sm btn-light" aria-pressed={!bloquear} onClick={() => setBloquear(!bloquear)}>
                {bloquear
                    ? <><LockOpen size={16} aria-hidden="true" /> Habilitar edición</>
                    : <><Lock size={16} aria-hidden="true" /> Bloquear edición</>}
            </button>
        </div>
        <div className="card-body p-0">
            <div className="row g-0">
                <div className="col-12 p-4 border-bottom">
                    <TabAntecedentesPerinatales isAntBlocked={bloquear} {...perinatales} />
                </div>
                <div className="col-12 col-xl-6 p-4 border-end border-bottom">
                    <TabAntecedentesPersonales isAntBlocked={bloquear} {...personales} />
                </div>
                <div className="col-12 col-xl-6 p-4 border-bottom">
                    <TabInmunizaciones isAntBlocked={bloquear} {...inmunizaciones} />
                </div>
                <div className="col-12 p-4">
                    <TabDesarrolloPsicomotor isAntBlocked={bloquear} {...desarrollo} />
                </div>
            </div>
        </div>
    </div>
);
