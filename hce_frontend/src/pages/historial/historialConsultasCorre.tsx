import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';

import { AlertaAlergia } from './components/alertaAlergia';
import { VistaIdentificacion } from './components/VistaIdentificacion';
import { SeccionAntecedentes } from './components/SeccionAntecedentes';
import { TabsConsultaActual } from './components/TabsConsultaActual';

import { obtenerPacientes, agregarConsulta, actualizarConsultaExistente } from '../../services/dbPacienteService';
import { calcularIMC, obtenerZScore, calcularEdadMeses } from './medicaCalcular';

import type { EstadoVacuna } from './TabInmunizaciones';
import type { Diagnostico, ExamenSegmentario, ResultadoExamen, SignosVitalesFormulario } from '../../models/Consulta';
import type { Paciente } from '../../models/Paciente';
import { fechaHoy, horaAhora } from '../../utils/fecha.utils';

const signosVitalesIniciales: SignosVitalesFormulario = {
    peso: '',
    talla: '',
    temperatura: '',
    fc: '',
    fr: '',
    spo2: '',
    paSistolica: '',
    paDiastolica: '',
    perimetroCefalico: '',
    glasgow: '',
    aspectoGeneral: ''
};

const examenSegmentarioInicial: ExamenSegmentario = {
    aspecto: { Consciente: true, Alerta: true, Activo: true, Decaído: false },
    piel: { Ictericia: false, Cianosis: false, Rash: false, Normal: true },
    cabeza: { 'Fontanela Anterior': true, 'Fontanela Posterior': false, Adenopatías: false, Normal: true, Otros: false },
    cabezaOtros: '',
    cardio: { 'Ruidos cardiacos': true, 'Murmullo vesicular': true, Soplos: false },
    abdomen: { Blando: true, Depresible: true, Hepatomegalia: false },
    neuro: { Reflejos: true, Tono: true }
};

export default function HistorialConsultas() {
    const { cedula } = useParams<{ cedula: string }>();
    const navigate = useNavigate();
    const location = useLocation();

    const [tabActiva, setTabActiva] = useState('anamnesis');
    const [pacienteActual, setPacienteActual] = useState<Paciente | null>(null);
    const [bloquearAntecedentes, setBloquearAntecedentes] = useState(true);

    const [motivoConsulta, setMotivoConsulta] = useState('');
    const [enfermedadActual, setEnfermedadActual] = useState('');

    const [productoGestacion, setProductoGestacion] = useState('');
    const [edadGestacional, setEdadGestacional] = useState<number | ''>('');
    const [viaParto, setViaParto] = useState('');
    const [pesoNacimiento, setPesoNacimiento] = useState<number | ''>('');
    const [tallaNacimiento, setTallaNacimiento] = useState<number | ''>('');
    const [apgar, setApgar] = useState({ apariencia: 0, pulso: 0, reflejos: 0, tonoMuscular: 0, respiracion: 0 });
    const [checksComplicaciones, setChecksComplicaciones] = useState({ sdr: false, ictericia: false, sepsis: false, ninguna: true });
    const [descripcionComplicaciones, setDescripcionComplicaciones] = useState('');

    const [enfermedadesCronicas, setEnfermedadesCronicas] = useState<Record<string, boolean>>({ Asma: false, Diabetes: false, Cardiopatías: false, Epilepsia: false, Otros: false });
    const [hospitalizaciones, setHospitalizaciones] = useState({ tiene: false, descripcion: '', fecha: '' });
    const [cirugias, setCirugias] = useState({ tiene: false, descripcion: '', fecha: '' });
    const [alergias, setAlergias] = useState({ tiene: false, descripcion: '' });
    const [familiares, setFamiliares] = useState<Record<string, boolean>>({ HTA: false, Diabetes: false, Cáncer: false, Genéticas: false, Ninguna: false, Otros: false });
    const [descripcionCronicas, setDescripcionCronicas] = useState('');
    const [descripcionOtrasCronicas, setDescripcionOtrasCronicas] = useState('');

    const [estadoVacunacion, setEstadoVacunacion] = useState('');
    const [vacunasFaltantes, setVacunasFaltantes] = useState<Record<string, EstadoVacuna>>({});
    const [desarrollo, setDesarrollo] = useState({ sostenCefalico: '', sedestacion: '', deambulacion: '', lenguaje: '', desconoce: false });
    const [alimentacion, setAlimentacion] = useState({
        lactancia: { checked: false, duracion: '' },
        formula: { checked: false, tipo: '' },
        ablactacion: { checked: false, edadInicio: '' }
    });

    const [signosVitales, setSignosVitales] = useState(signosVitalesIniciales);
    const [examenSegmentario, setExamenSegmentario] = useState<ExamenSegmentario>(examenSegmentarioInicial);
    const [evolucionClinica, setEvolucionClinica] = useState('');
    const [diagnosticoPrincipal, setDiagnosticoPrincipal] = useState<Diagnostico>({ id: uuidv4(), cie10: '', descripcion: '', tipo: 'Presuntivo' });
    const [diagnosticosSecundarios, setDiagnosticosSecundarios] = useState<Diagnostico[]>([]);
    const [estudiosSolicitados, setEstudiosSolicitados] = useState('');
    const [resultadosExamenes, setResultadosExamenes] = useState<ResultadoExamen[]>([]);
    const [planFarmacologico, setPlanFarmacologico] = useState({ esquema: '', viaVenosa: '', viaOral: '' });
    const [planNoFarmacologico, setPlanNoFarmacologico] = useState({ hidratacion: false, dieta: false, oxigeno: false, fisio: false, otros: '' });
    const [pronostico, setPronostico] = useState('Bueno');
    const [proximaCita, setProximaCita] = useState('');
    const [referenciaHospital, setReferenciaHospital] = useState(false);
    const [motivoReferencia, setMotivoReferencia] = useState('');

    useEffect(() => {
        const cargarPaciente = async () => {
            const lista = await obtenerPacientes();
            const encontrado = lista.find((p: Paciente) => (p.cedula && String(p.cedula) === String(cedula)) || p.uuidOffline === cedula);
            if (encontrado) {
                setPacienteActual(encontrado);
                const historia = encontrado.historiaClinica || [];
                setBloquearAntecedentes(historia.length > 0);

                if (historia.length > 0) {
                    const ult = historia[historia.length - 1];
                    if (ult.antecedentes?.personales?.alergias) setAlergias(ult.antecedentes.personales.alergias);
                }
            }
        };
        cargarPaciente();

        const consultaEdicion = location.state?.consultaAEditar;
        if (consultaEdicion) {
            // Carga única de la consulta que se va a editar al abrir la pantalla.
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setMotivoConsulta(consultaEdicion.motivo || '');
            setEnfermedadActual(consultaEdicion.enfermedadActual || '');
            setSignosVitales({ ...signosVitalesIniciales, ...(consultaEdicion.examenFisico?.vitales || {}) });
            setExamenSegmentario({ ...examenSegmentarioInicial, ...(consultaEdicion.examenFisico?.segmentario || {}) });
            setEvolucionClinica(consultaEdicion.examenFisico?.evolucion || '');

            const vacunacion = consultaEdicion.antecedentes?.vacunacion;
            if (typeof vacunacion === 'string') {
                setEstadoVacunacion(vacunacion);
                setVacunasFaltantes({});
            } else if (vacunacion) {
                setEstadoVacunacion(vacunacion.estado || '');
                setVacunasFaltantes(vacunacion.vacunas || {});
            }

            if (consultaEdicion.diagnostico?.principal) setDiagnosticoPrincipal(consultaEdicion.diagnostico.principal);
            if (consultaEdicion.diagnostico?.secundarios) setDiagnosticosSecundarios(consultaEdicion.diagnostico.secundarios);
            if (consultaEdicion.diagnostico?.estudios) setEstudiosSolicitados(consultaEdicion.diagnostico.estudios);
            if (consultaEdicion.diagnostico?.resultados) setResultadosExamenes(consultaEdicion.diagnostico.resultados);
            if (consultaEdicion.diagnostico?.plan?.farmacologico) setPlanFarmacologico(consultaEdicion.diagnostico.plan.farmacologico);
            if (consultaEdicion.diagnostico?.plan?.noFarmacologico) setPlanNoFarmacologico(consultaEdicion.diagnostico.plan.noFarmacologico);
            setPronostico(consultaEdicion.diagnostico?.pronostico || 'Bueno');
            setProximaCita(consultaEdicion.diagnostico?.proximaCita || '');
            setReferenciaHospital(Boolean(consultaEdicion.diagnostico?.cierre?.referenciaHospital ?? consultaEdicion.referenciaHospital));
            setMotivoReferencia(consultaEdicion.diagnostico?.cierre?.motivoReferencia || consultaEdicion.motivoReferencia || '');
        }
    }, [cedula, location.state]);

    const edadM = useMemo(() => pacienteActual ? calcularEdadMeses(pacienteActual.fechaNacimiento) : 0, [pacienteActual]);

    const edadFormateada = useMemo(() => {
        if (!edadM) return '';
        const anios = Math.floor(edadM / 12);
        const meses = edadM % 12;
        if (anios === 0) return `${meses} meses`;
        if (meses === 0) return `${anios} años`;
        return `${anios} años, ${meses} meses`;
    }, [edadM]);

    const resIMC = useMemo(() => {
        const p = parseFloat(signosVitales.peso);
        const t = parseFloat(signosVitales.talla);
        return (p && t) ? calcularIMC(p, t) : { valor: '0.00', interpretacion: 'Pendiente', color: '#6c757d' };
    }, [signosVitales.peso, signosVitales.talla]);

    const zP = useMemo(() => obtenerZScore('Peso/Edad', parseFloat(signosVitales.peso), edadM), [signosVitales.peso, edadM]);
    const zT = useMemo(() => obtenerZScore('Talla/Edad', parseFloat(signosVitales.talla), edadM), [signosVitales.talla, edadM]);
    const zI = useMemo(() => obtenerZScore('IMC/Edad', parseFloat(resIMC.valor), edadM), [resIMC.valor, edadM]);

    const handleGuardar = async () => {
        if (!diagnosticoPrincipal.cie10) {
            alert('Debe ingresar el diagnóstico principal.');
            setTabActiva('diagnostico');
            return;
        }

        try {
            const consultaCompleta = {
                id: location.state?.consultaAEditar?.id || uuidv4(),
                // Al editar se conserva la fecha y hora en que se atendió al paciente.
                fecha: location.state?.consultaAEditar?.fecha || fechaHoy(),
                hora: location.state?.consultaAEditar?.hora || horaAhora(),
                motivo: motivoConsulta,
                enfermedadActual,
                antecedentes: {
                    perinatales: { productoGestacion, edadGestacional, viaParto, pesoNacimiento, tallaNacimiento, apgar, checksComplicaciones, descripcionComplicaciones },
                    vacunacion: {
                        estado: estadoVacunacion,
                        vacunas: estadoVacunacion === 'Incompleto' ? vacunasFaltantes : {}
                    },
                    personales: { enfermedadesCronicas, hospitalizaciones, cirugias, alergias, familiares, descripcionCronicas, descripcionOtrasCronicas },
                    desarrollo: { hitos: desarrollo, alimentacion }
                },
                examenFisico: { vitales: signosVitales, segmentario: examenSegmentario, evolucion: evolucionClinica, nutricion: { resIMC, zP, zT, zI } },
                diagnostico: {
                    principal: diagnosticoPrincipal,
                    secundarios: diagnosticosSecundarios,
                    estudios: estudiosSolicitados,
                    resultados: resultadosExamenes,
                    plan: { farmacologico: planFarmacologico, noFarmacologico: planNoFarmacologico },
                    pronostico,
                    proximaCita,
                    impresion: enfermedadActual,
                    cierre: { referenciaHospital, motivoReferencia: referenciaHospital ? motivoReferencia : '' }
                },
                referenciaHospital,
                motivoReferencia: referenciaHospital ? motivoReferencia : ''
            };

            console.log('[DEBUG] Guardando consulta para cédula:', cedula, consultaCompleta);

            const exito = location.state?.consultaAEditar
                ? await actualizarConsultaExistente(cedula!, consultaCompleta)
                : await agregarConsulta(cedula!, consultaCompleta);

            if (exito) {
                alert('Consulta guardada exitosamente.');
                navigate('/pacientes/consulta');
            } else {
                alert('Error: No se pudo guardar la consulta. Paciente no encontrado en la base de datos local.');
                console.error('[ERROR] agregarConsulta retornó false. Paciente con cédula', cedula, 'no encontrado en IndexedDB.');
            }
        } catch (error) {
            console.error('[ERROR] Error al guardar consulta:', error);
            alert('Error al guardar la consulta: ' + (error instanceof Error ? error.message : String(error)));
        }
    };

    return (
        <div className="consulta">
            <header className="consulta-barra">
                <div className="min-w-0">
                    <h1 className="h4 m-0">Historia clínica</h1>
                    <p className="m-0 text-muted">Nueva consulta: {pacienteActual?.nombres} {pacienteActual?.apellidos} {edadFormateada ? `(${edadFormateada})` : ''}</p>
                </div>
                <div className="page-header-actions">
                    <button type="button" className="btn btn-light" onClick={() => navigate(-1)}>
                        <i className="bi bi-x-lg" aria-hidden="true"></i>Cancelar
                    </button>
                    <button type="button" className="btn btn-primary" onClick={handleGuardar} id="btn-guardar-todo">
                        <i className="bi bi-check2-all" aria-hidden="true"></i>Guardar todo
                    </button>
                </div>
            </header>

            <AlertaAlergia tiene={alergias.tiene} descripcion={alergias.descripcion} />

            <div className="container-xl p-4">
                <VistaIdentificacion cedula={cedula} paciente={pacienteActual} />

                <div className="card shadow-sm border-0 mb-4 overflow-hidden">
                    <div className="card-body p-0">
                        <SeccionAntecedentes
                            bloquear={bloquearAntecedentes} setBloquear={setBloquearAntecedentes}
                            perinatales={{ productoGestacion, setProductoGestacion, edadGestacional, setEdadGestacional, viaParto, setViaParto, pesoNacimiento, setPesoNacimiento, tallaNacimiento, setTallaNacimiento, apgar, setApgar, checksComplicaciones, setChecksComplicaciones, descripcionComplicaciones, setDescripcionComplicaciones }}
                            personales={{ enfermedadesCronicas, setEnfermedadesCronicas, hospitalizaciones, setHospitalizaciones, cirugias, setCirugias, alergias, setAlergias, familiares, setFamiliares, descripcionCronicas, setDescripcionCronicas, descripcionOtrasCronicas, setDescripcionOtrasCronicas }}
                            inmunizaciones={{ estadoVacunacion, setEstadoVacunacion, vacunasFaltantes, setVacunasFaltantes }}
                            desarrollo={{ desarrollo, setDesarrollo, alimentacion, setAlimentacion }}
                        />
                    </div>
                </div>

                <div className="card shadow-sm border-0">
                    <div className="card-body p-4">
                        <TabsConsultaActual
                            tabActiva={tabActiva} setTabActiva={setTabActiva}
                            anamnesis={{ motivoConsulta, setMotivoConsulta, enfermedadActual, setEnfermedadActual }}
                            fisico={{ signosVitales, setSignosVitales, examenSegmentario, setExamenSegmentario, zP, zT, zI, resIMC, evolucionClinica, setEvolucionClinica, pacienteActual }}
                            diagnostico={{ diagnosticoPrincipal, setDiagnosticoPrincipal, diagnosticosSecundarios, setDiagnosticosSecundarios, estudiosSolicitados, setEstudiosSolicitados, resultadosExamenes, setResultadosExamenes, planFarmacologico, setPlanFarmacologico, planNoFarmacologico, setPlanNoFarmacologico, pronostico, setPronostico, proximaCita, setProximaCita, referenciaHospital, setReferenciaHospital, motivoReferencia, setMotivoReferencia, handleGuardar }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
