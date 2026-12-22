import React from 'react';

type ApgarType = {
  apariencia: number;
  pulso: number;
  reflejos: number;
  tonoMuscular: number;
  respiracion: number;
};

type ComplicacionesType = {
  ninguna: boolean;
  sdr: boolean;
  ictericia: boolean;
  sepsis: boolean;
};

interface Props {
  isAntBlocked: boolean;
  productoGestacion: string;
  setProductoGestacion: (val: string) => void;
  edadGestacional: number | "";
  setEdadGestacional: (val: number | "") => void;
  viaParto: string;
  setViaParto: (val: string) => void;
  pesoNacimiento: number | "";
  setPesoNacimiento: (val: number | "") => void;
  tallaNacimiento: number | "";
  setTallaNacimiento: (val: number | "") => void;
  apgar: ApgarType;
  setApgar: React.Dispatch<React.SetStateAction<ApgarType>>;
  checksComplicaciones: ComplicacionesType;
  setChecksComplicaciones: React.Dispatch<React.SetStateAction<ComplicacionesType>>;
  descripcionComplicaciones: string;
  setDescripcionComplicaciones: (val: string) => void;
}

// Texto visible de cada complicación (las claves son las que se guardan).
const ETIQUETAS_COMPLICACIONES: Record<string, string> = { sdr: 'SDR', ictericia: 'Ictericia', sepsis: 'Sepsis', ninguna: 'Ninguna' };

export const TabAntecedentesPerinatales: React.FC<Props> = ({
  isAntBlocked,
  productoGestacion,
  setProductoGestacion,
  edadGestacional,
  setEdadGestacional,
  viaParto,
  setViaParto,
  pesoNacimiento,
  setPesoNacimiento,
  tallaNacimiento,
  setTallaNacimiento,
  apgar,
  setApgar,
  checksComplicaciones,
  setChecksComplicaciones,
  descripcionComplicaciones,
  setDescripcionComplicaciones
}) => {
  const [noRecuerdaPeso, setNoRecuerdaPeso] = React.useState(false);
  const [noRecuerdaTalla, setNoRecuerdaTalla] = React.useState(false);
  const [noRecuerdaApgar, setNoRecuerdaApgar] = React.useState(false);

  // Total Apgar
  const totalApgar =
    Number(apgar.apariencia || 0) +
    Number(apgar.pulso || 0) +
    Number(apgar.reflejos || 0) +
    Number(apgar.tonoMuscular || 0) +
    Number(apgar.respiracion || 0);

  

  // Clasificación clínica
  const clasificacionApgar =
    totalApgar >= 7 ? "Normal" :
    totalApgar >= 4 ? "Intermedio" :
    "Bajo (reanimación inmediata)";

  const colorApgar =
    totalApgar >= 7 ?  "bg-success" :
    totalApgar >= 4 ? "bg-warning text-dark" :
    "bg-danger";

  const handleApgarChange = (campo: keyof ApgarType, valor: string) => {
    const numero = Number(valor);
    setApgar(prev => ({
      ...prev,
      [campo]: numero
    }));
  };

  const handleComplicacionChange = (campo: keyof ComplicacionesType, checked: boolean) => {
    if (campo === 'ninguna' && checked) {
      setChecksComplicaciones({ ninguna: true, sdr: false, ictericia: false, sepsis: false });
    } else {
      setChecksComplicaciones(prev => ({ ...prev, [campo]: checked, ninguna: false }));
    }
  };

  return (
    <div className="row g-3 w-100 m-0">
      <div className="col-12 border-bottom pb-2 mb-2">
        <h3 className="h6 titulo-seccion">Antecedentes perinatales</h3>
      </div>

      <div className="col-md-4">
        <label htmlFor="perinatal-1-producto-gestacion" className="form-label">Producto de la gestación</label>
        <select id="perinatal-1-producto-gestacion" className="form-select" disabled={isAntBlocked} value={productoGestacion} onChange={e => setProductoGestacion(e.target.value)}>
          <option value="">Seleccionar</option>
          <option>Única</option><option>Gemelar</option><option>Múltiple</option>
        </select>
      </div>

      <div className="col-md-4">
        <label htmlFor="perinatal-2-semanas-de-gestacion" className="form-label">Semanas de gestación</label>
        <input id="perinatal-2-semanas-de-gestacion" type="number" className="form-control" disabled={isAntBlocked} value={edadGestacional}
          onChange={e => setEdadGestacional(e.target.value === "" ? "" : Number(e.target.value))} />
      </div>

      <div className="col-md-4">
        <label htmlFor="perinatal-3-via-parto" className="form-label">Vía del parto</label>
        <select id="perinatal-3-via-parto" className="form-select" disabled={isAntBlocked} value={viaParto} onChange={e => setViaParto(e.target.value)}>
          <option value="">Seleccionar</option>
          <option>Vaginal</option><option>Cesárea</option>
        </select>
      </div>

      <div className="col-md-4">
        <div className="d-flex justify-content-between align-items-center">
          <label htmlFor="peso-nacer" className="form-label">Peso (g)</label>
          <div className="form-check form-check-inline mb-0 me-0">
            <input id="perinatal-4-no-recuerda" className="form-check-input" type="checkbox" disabled={isAntBlocked} checked={noRecuerdaPeso} onChange={e => { setNoRecuerdaPeso(e.target.checked); if(e.target.checked) setPesoNacimiento(""); }} />
            <label htmlFor="perinatal-4-no-recuerda" className="form-check-label small text-muted">No recuerda</label>
          </div>
        </div>
        <input id="peso-nacer" type="number" className="form-control" disabled={isAntBlocked || noRecuerdaPeso} value={pesoNacimiento}
          onChange={e => setPesoNacimiento(e.target.value === "" ? "" : Number(e.target.value))} />
      </div>

      <div className="col-md-4">
        <div className="d-flex justify-content-between align-items-center">
          <label htmlFor="talla-nacer" className="form-label">Talla (cm)</label>
          <div className="form-check form-check-inline mb-0 me-0">
            <input id="perinatal-5-no-recuerda" className="form-check-input" type="checkbox" disabled={isAntBlocked} checked={noRecuerdaTalla} onChange={e => { setNoRecuerdaTalla(e.target.checked); if(e.target.checked) setTallaNacimiento(""); }} />
            <label htmlFor="perinatal-5-no-recuerda" className="form-check-label small text-muted">No recuerda</label>
          </div>
        </div>
        <input id="talla-nacer" type="number" className="form-control" disabled={isAntBlocked || noRecuerdaTalla} value={tallaNacimiento}
          onChange={e => setTallaNacimiento(e.target.value === "" ? "" : Number(e.target.value))} />
      </div>

      {/* APGAR */}
      <div className="col-12 mt-3">
        <div className="card bg-light border-0 shadow-sm">
          <div className="card-body">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div className="d-flex align-items-center gap-3">
                <span className="fw-bold text-primary">Prueba de Apgar</span>
                <div className="form-check mb-0">
                  <input className="form-check-input" type="checkbox" id="checkApgar" disabled={isAntBlocked} checked={noRecuerdaApgar} onChange={e => { setNoRecuerdaApgar(e.target.checked); if(e.target.checked) setApgar({ apariencia: 0, pulso: 0, reflejos: 0, tonoMuscular: 0, respiracion: 0 }); }} />
                  <label className="form-check-label small text-muted" htmlFor="checkApgar">No recuerda</label>
                </div>
              </div>

              <div className="text-end">
                {noRecuerdaApgar ? (
                  <span className="badge fs-6 bg-secondary">Desconocido</span>
                ) : (
                  <>
                    <span className={`badge fs-6 ${colorApgar}`}>
                      Total: {totalApgar} / 10
                    </span>
                    <div className="small mt-1">
                      Promedio: {clasificacionApgar}
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="row g-2 text-center">
              {[
                { key: 'apariencia', label: 'Apariencia' },
                { key: 'pulso', label: 'Pulso' },
                { key: 'reflejos', label: 'Reflejos' },
                { key: 'tonoMuscular', label: 'Tono' },
                { key: 'respiracion', label: 'Respiración' }
              ].map(({ key, label }) => (
                <div className="col-4 col-md" key={key}>
                  <label htmlFor={`perinatal-6-${label}`.replace(/\s/g, '-')} className="form-label">{label}</label>
                  <select id={`perinatal-6-${label}`.replace(/\s/g, '-')}
                    className="form-select form-select-sm"
                    disabled={isAntBlocked || noRecuerdaApgar}
                    value={apgar[key as keyof ApgarType]}
                    onChange={e => handleApgarChange(key as keyof ApgarType, e.target.value)}
                  >
                    <option value={0}>0</option>
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* COMPLICACIONES */}
      <div className="col-12 mt-3">
        <p className="small fw-bold mb-2">Complicaciones</p>
        <div className="d-flex gap-3 mb-2 flex-wrap">
          {Object.entries(checksComplicaciones).map(([key, val]) => (
            <div className="form-check" key={key}>
              <input id={`perinatal-7-${key}`.replace(/\s/g, '-')} className="form-check-input" type="checkbox" checked={val}
                onChange={e => handleComplicacionChange(key as keyof ComplicacionesType, e.target.checked)}
                disabled={isAntBlocked} />
              <label htmlFor={`perinatal-7-${key}`.replace(/\s/g, '-')} className="form-check-label small">{ETIQUETAS_COMPLICACIONES[key] ?? key}</label>
            </div>
          ))}
        </div>
        <textarea className="form-control" disabled={isAntBlocked || checksComplicaciones.ninguna} rows={2} aria-label="Descripción de las complicaciones"
          placeholder="Descripción opcional…" value={descripcionComplicaciones}
          onChange={e => setDescripcionComplicaciones(e.target.value)} />
      </div>
    </div>
  );
};
