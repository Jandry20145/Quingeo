import { TabAnamnesis, type TabAnamnesisProps } from '../TabAnamnesis';
import { TabExamenFisico, type TabExamenFisicoProps } from '../tabExamenFisico';
import { TabDiagnostico, type TabDiagnosticoProps } from '../TabDiagnostico';
import type { Medida } from '../../../models/Consulta';
import type { Paciente } from '../../../models/Paciente';

interface Props {
    tabActiva: string;
    setTabActiva: (tab: string) => void;
    anamnesis: TabAnamnesisProps;
    fisico: {
        signosVitales: TabExamenFisicoProps['signosVitales'];
        setSignosVitales: TabExamenFisicoProps['setSignosVitales'];
        examenSegmentario: TabExamenFisicoProps['examenSegmentario'];
        setExamenSegmentario: TabExamenFisicoProps['setExamenSegmentario'];
        zP: Medida;
        zT: Medida;
        zI: Medida;
        resIMC: Medida;
        evolucionClinica: string;
        setEvolucionClinica: (valor: string) => void;
        pacienteActual: Paciente | null;
    };
    diagnostico: {
        diagnosticoPrincipal: TabDiagnosticoProps['diagnosticoPrincipal'];
        setDiagnosticoPrincipal: TabDiagnosticoProps['setDiagnosticoPrincipal'];
        diagnosticosSecundarios: TabDiagnosticoProps['secundarios'];
        setDiagnosticosSecundarios: TabDiagnosticoProps['setSecundarios'];
        estudiosSolicitados: string;
        setEstudiosSolicitados: (valor: string) => void;
        resultadosExamenes: TabDiagnosticoProps['resultados'];
        setResultadosExamenes: TabDiagnosticoProps['setResultados'];
        planFarmacologico: TabDiagnosticoProps['planFarmacologico'];
        setPlanFarmacologico: TabDiagnosticoProps['setPlanFarmacologico'];
        planNoFarmacologico: TabDiagnosticoProps['planNoFarmacologico'];
        setPlanNoFarmacologico: TabDiagnosticoProps['setPlanNoFarmacologico'];
        pronostico: string;
        setPronostico: (valor: string) => void;
        proximaCita: string;
        setProximaCita: (valor: string) => void;
        referenciaHospital: boolean;
        setReferenciaHospital: (valor: boolean) => void;
        motivoReferencia: string;
        setMotivoReferencia: (valor: string) => void;
        handleGuardar: () => void;
    };
}

export const TabsConsultaActual = ({ tabActiva, setTabActiva, anamnesis, fisico, diagnostico }: Props) => (
    <div>
        <ul className="nav nav-tabs mb-4" role="tablist">
            {[
                { id: 'anamnesis', label: 'Anamnesis' },
                { id: 'fisico', label: 'Examen físico' },
                { id: 'diagnostico', label: 'Diagnóstico' }
            ].map((t) => (
                <li className="nav-item" role="presentation" key={t.id}>
                    <button type="button" role="tab" id={`pestana-${t.id}`} aria-selected={tabActiva === t.id} aria-controls="panel-consulta" className={`nav-link ${tabActiva === t.id ? 'active' : ''}`} onClick={() => setTabActiva(t.id)}>{t.label}</button>
                </li>
            ))}
        </ul>
        <div className="card card-body" role="tabpanel" id="panel-consulta" aria-labelledby={`pestana-${tabActiva}`}>
            {tabActiva === 'anamnesis' && <TabAnamnesis {...anamnesis} />}
            {tabActiva === 'fisico' && (
                <TabExamenFisico
                    signosVitales={fisico.signosVitales} setSignosVitales={fisico.setSignosVitales}
                    examenSegmentario={fisico.examenSegmentario} setExamenSegmentario={fisico.setExamenSegmentario}
                    zPesoEdad={fisico.zP} zTallaEdad={fisico.zT} zIMCEdad={fisico.zI} resultadoIMC={fisico.resIMC}
                    evolucionClinica={fisico.evolucionClinica} setEvolucionClinica={fisico.setEvolucionClinica}
                    paciente={fisico.pacienteActual}
                />
            )}
            {tabActiva === 'diagnostico' && (
                <TabDiagnostico
                    diagnosticoPrincipal={diagnostico.diagnosticoPrincipal} setDiagnosticoPrincipal={diagnostico.setDiagnosticoPrincipal}
                    secundarios={diagnostico.diagnosticosSecundarios} setSecundarios={diagnostico.setDiagnosticosSecundarios}
                    estudios={diagnostico.estudiosSolicitados} setEstudios={diagnostico.setEstudiosSolicitados}
                    resultados={diagnostico.resultadosExamenes} setResultados={diagnostico.setResultadosExamenes}
                    planFarmacologico={diagnostico.planFarmacologico} setPlanFarmacologico={diagnostico.setPlanFarmacologico}
                    planNoFarmacologico={diagnostico.planNoFarmacologico} setPlanNoFarmacologico={diagnostico.setPlanNoFarmacologico}
                    pronostico={diagnostico.pronostico} setPronostico={diagnostico.setPronostico}
                    proximaCita={diagnostico.proximaCita} handleProximaCitaChange={(e) => diagnostico.setProximaCita(e.target.value)}
                    referenciaHospital={diagnostico.referenciaHospital} setReferenciaHospital={diagnostico.setReferenciaHospital}
                    motivoReferencia={diagnostico.motivoReferencia} setMotivoReferencia={diagnostico.setMotivoReferencia}
                    handleGuardar={diagnostico.handleGuardar}
                />
            )}
        </div>
    </div>
);
