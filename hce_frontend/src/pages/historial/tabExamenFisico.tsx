import type { Dispatch, FC, SetStateAction } from 'react';
import type { ExamenSegmentario, Medida, SeccionSegmentario, SignosVitalesFormulario } from '../../models/Consulta';
import type { Paciente } from '../../models/Paciente';
import { CAMPOS_VITALES, calcularEdadMeses, interpretarGlasgow } from './medicaCalcular';

export interface TabExamenFisicoProps {
  signosVitales: SignosVitalesFormulario;
  setSignosVitales: Dispatch<SetStateAction<SignosVitalesFormulario>>;
  examenSegmentario: ExamenSegmentario;
  setExamenSegmentario: Dispatch<SetStateAction<ExamenSegmentario>>;
  zPesoEdad: Medida;
  zTallaEdad: Medida;
  zIMCEdad: Medida;
  resultadoIMC?: Medida;
  evolucionClinica: string;
  setEvolucionClinica: (val: string) => void;
  paciente: Paciente | null;
}

export const TabExamenFisico: FC<TabExamenFisicoProps> = ({
  signosVitales,
  setSignosVitales,
  examenSegmentario,
  setExamenSegmentario,
  zPesoEdad,
  zTallaEdad,
  zIMCEdad,
  resultadoIMC,
  evolucionClinica,
  setEvolucionClinica,
  paciente: _paciente
}) => {
  const edadMeses = _paciente?.fechaNacimiento ? calcularEdadMeses(_paciente.fechaNacimiento) : 0;
  const isCampoDisabled = (id: string) => id === 'perimetroCefalico' ? edadMeses > 36 : false;

  const toggleSegmentario = (grupo: SeccionSegmentario, item: string) => {
    setExamenSegmentario({
      ...examenSegmentario,
      [grupo]: {
        ...(examenSegmentario?.[grupo] || {}),
        [item]: !examenSegmentario?.[grupo]?.[item]
      }
    });
  };

  const setTextoCabezaOtros = (value: string) => {
    setExamenSegmentario({
      ...examenSegmentario,
      cabezaOtros: value
    });
  };

  const CurvaZGrafica = ({ medida }: { medida: Medida }) => {
    const v = parseFloat(medida.valor);
    if (Number.isNaN(v)) return null;
    const posicion = Math.min(Math.max(((v + 3) / 6) * 100, 0), 100);

    return (
      <div className="mt-2 mb-3 px-1 w-100">
        <div className="curva-z" role="img" aria-label={`Puntuación Z ${v.toFixed(2)}, entre -3 y +3`}>
          <span className="curva-z-tramo curva-z-tramo--fuera" style={{ width: '16.6%' }}></span>
          <span className="curva-z-tramo curva-z-tramo--limite" style={{ width: '16.6%' }}></span>
          <span className="curva-z-tramo curva-z-tramo--normal" style={{ width: '33.4%' }}></span>
          <span className="curva-z-tramo curva-z-tramo--limite" style={{ width: '16.6%' }}></span>
          <span className="curva-z-tramo curva-z-tramo--fuera" style={{ width: '16.6%' }}></span>
          <span className="curva-z-marca" style={{ left: `${posicion}%` }}></span>
        </div>
      </div>
    );
  };

  return (
    <div className="row g-3 w-100 m-0">
      <div className="col-12 border-bottom pb-2">
        <h3 className="h6 titulo-seccion">Signos vitales y antropometría</h3>
      </div>

      <div className="col-12">
        <div className="card border-0 shadow-sm bg-white p-3">
          <div className="row g-2">
            {CAMPOS_VITALES.filter(campo => campo.id !== 'glasgow').map((campo) => (
              <div className="col-6 col-sm-4 col-md-2" key={campo.id}>
                <label htmlFor={`vital-${campo.id}`} className="form-label">{campo.label}</label>
                <input id={`vital-${campo.id}`}
                  type="number"
                  inputMode="decimal"
                  min={campo.min}
                  max={campo.max}
                  step={campo.entero ? 1 : 'any'}
                  className="form-control form-control-sm"
                  value={signosVitales?.[campo.id] ?? ''}
                  disabled={isCampoDisabled(campo.id)}
                  onChange={e => setSignosVitales({ ...signosVitales, [campo.id]: e.target.value })}
                  title={isCampoDisabled(campo.id) && campo.id === 'perimetroCefalico' ? 'Se mide hasta los 3 años' : ''}
                />
              </div>
            ))}

            <div className="col-6 col-sm-4 col-md-2">
              <label htmlFor="vital-glasgow" className="form-label">Glasgow</label>
              <input id="vital-glasgow"
                type="number"
                min="3"
                max="15"
                className={`form-control form-control-sm ${signosVitales?.glasgow && (Number(signosVitales.glasgow) < 3 || Number(signosVitales.glasgow) > 15) ? 'is-invalid' : 'border-primary'}`}
                value={signosVitales?.glasgow ?? ''}
                onChange={e => setSignosVitales({ ...signosVitales, glasgow: e.target.value })}
                placeholder="3-15"
              />
            </div>
            <div className="col-6 col-sm-4 col-md-2">
              <label htmlFor="examen-3-aspecto-general" className="form-label">Nivel de conciencia</label>
              <input id="examen-3-aspecto-general" type="text" className="form-control form-control-sm bg-light" value={interpretarGlasgow(Number(signosVitales?.glasgow))} readOnly placeholder="Según Glasgow" />
            </div>
          </div>
        </div>
      </div>

      <div className="col-12 mt-2">
        <div className="card border-0 shadow-sm bg-light p-3">
          <div className="fw-bold text-secondary small d-block mb-2 text-center">Evaluación nutricional, tablas de la OMS (puntuación Z)</div>
          <div className="row text-center g-3">
            <div className="col-12 col-md-3">
              <div className="small text-muted">IMC</div>
              <div className="fw-bold fs-5">{resultadoIMC?.valor || '—'}</div>
              <div className={`small ${resultadoIMC?.color || 'text-muted'}`}>{resultadoIMC?.interpretacion || 'Escriba peso y talla'}</div>
            </div>
            {[
              { label: 'Peso para la edad', value: zPesoEdad },
              { label: 'Talla para la edad', value: zTallaEdad },
              { label: 'IMC para la edad', value: zIMCEdad }
            ].map((item, idx) => (
              <div className="col-12 col-md-3" key={idx}>
                <div className="small text-muted fw-bold">{item.label}</div>
                <div className="fw-bold fs-5">{item.value.valor || '—'}</div>
                {item.value.interpretacion && <div className={`small ${item.value.color}`}>{item.value.interpretacion}</div>}
                <CurvaZGrafica medida={item.value} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="col-12 mt-3 border-bottom pb-2">
        <h3 className="h6 titulo-seccion">Examen físico segmentario</h3>
      </div>

      <div className="col-12">
        <div className="card border-0 shadow-sm p-3 bg-light">
          <div className="row g-4">
            <div className="col-12 col-md-4">
              <div className="small fw-bold text-success border-bottom d-block mb-2">Aspecto general</div>
              <div className="d-flex flex-wrap gap-2">
                {['Consciente', 'Alerta', 'Activo', 'Decaído'].map(item => (
                  <div className="form-check" key={item}>
                    <input id={`examen-4-${item}`.replace(/\s/g, '-')} className="form-check-input" type="checkbox" checked={examenSegmentario?.aspecto?.[item] || false} onChange={() => toggleSegmentario('aspecto', item)} />
                    <label htmlFor={`examen-4-${item}`.replace(/\s/g, '-')} className="form-check-label small">{item}</label>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div className="small fw-bold text-success border-bottom d-block mb-2">Piel y faneras</div>
              <div className="d-flex flex-wrap gap-2">
                {['Ictericia', 'Cianosis', 'Rash', 'Normal'].map(item => (
                  <div className="form-check" key={item}>
                    <input id={`examen-5-${item}`.replace(/\s/g, '-')} className="form-check-input" type="checkbox" checked={examenSegmentario?.piel?.[item] || false} onChange={() => toggleSegmentario('piel', item)} />
                    <label htmlFor={`examen-5-${item}`.replace(/\s/g, '-')} className="form-check-label small">{item}</label>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div className="d-flex align-items-center justify-content-between border-bottom mb-2">
                <div className="small fw-bold text-success mb-0">Cabeza y cuello</div>
                <span className="badge text-bg-light" title="Fontanela anterior: se cierra alrededor de los 18-24 meses. Fontanela posterior: se cierra alrededor de los 2-3 meses.">Info</span>
              </div>
              <div className="small text-muted mb-2">Fontanela anterior: 18-24 meses. Fontanela posterior: 2-3 meses.</div>
              <div className="d-flex flex-wrap gap-2">
                {['Fontanela Anterior', 'Fontanela Posterior', 'Adenopatías', 'Normal', 'Otros'].map(item => (
                  <div className="form-check" key={item}>
                    <input id={`examen-6-${item}`.replace(/\s/g, '-')} className="form-check-input" type="checkbox" checked={examenSegmentario?.cabeza?.[item] || false} onChange={() => toggleSegmentario('cabeza', item)} />
                    <label htmlFor={`examen-6-${item}`.replace(/\s/g, '-')} className="form-check-label small">{item}</label>
                  </div>
                ))}
              </div>
              {examenSegmentario?.cabeza?.Otros && (
                <input
                  type="text"
                  className="form-control form-control-sm mt-2"
                  value={examenSegmentario?.cabezaOtros || ''}
                  onChange={(e) => setTextoCabezaOtros(e.target.value)}
                  placeholder="Describa otros hallazgos en cabeza y cuello"
                />
              )}
            </div>

            <div className="col-12 col-md-6">
              <div className="small fw-bold text-success border-bottom d-block mb-2">Cardiopulmonar</div>
              <div className="d-flex flex-wrap gap-3">
                {['Ruidos cardiacos', 'Murmullo vesicular', 'Soplos', 'Crepitantes'].map(item => (
                  <div className="form-check" key={item}>
                    <input id={`examen-7-${item}`.replace(/\s/g, '-')} className="form-check-input" type="checkbox" checked={examenSegmentario?.cardio?.[item] || false} onChange={() => toggleSegmentario('cardio', item)} />
                    <label htmlFor={`examen-7-${item}`.replace(/\s/g, '-')} className="form-check-label small">{item}</label>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-12 col-md-6">
              <div className="small fw-bold text-success border-bottom d-block mb-2">Abdomen</div>
              <div className="d-flex flex-wrap gap-3">
                {['Blando', 'Depresible', 'Hepatomegalia', 'Esplenomegalia'].map(item => (
                  <div className="form-check" key={item}>
                    <input id={`examen-8-${item}`.replace(/\s/g, '-')} className="form-check-input" type="checkbox" checked={examenSegmentario?.abdomen?.[item] || false} onChange={() => toggleSegmentario('abdomen', item)} />
                    <label htmlFor={`examen-8-${item}`.replace(/\s/g, '-')} className="form-check-label small">{item}</label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="col-12 mt-3">
        <label htmlFor="examen-9-evolucion-clinica-hallaz" className="form-label">Evolución clínica y hallazgos adicionales</label>
        <textarea id="examen-9-evolucion-clinica-hallaz" className="form-control" rows={3} value={evolucionClinica} onChange={e => setEvolucionClinica(e.target.value)} placeholder="Describa el resumen del curso de la enfermedad…" />
      </div>
    </div>
  );
};
