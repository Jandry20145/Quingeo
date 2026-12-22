import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import { useToast } from '../../contexts/ToastContext';
import { syncService } from '../../services/syncService';

import { AlertaAlergia } from './components/alertaAlergia';
import { VistaIdentificacion } from './components/VistaIdentificacion';
import { SeccionAntecedentes } from './components/SeccionAntecedentes';
import { TabsConsultaActual } from './components/TabsConsultaActual';

import { obtenerPacientes, agregarConsulta, actualizarConsultaExistente } from '../../services/dbPacienteService';
import { calcularIMC, edadMesesOMS, errorEnVitales, imcDe, interpretarGlasgow, obtenerZScore } from './medicaCalcular';

import type { EstadoVacuna } from './TabInmunizaciones';
import type { Antecedentes, Consulta, Diagnostico, ExamenSegmentario, ResultadoExamen, SignosVitalesFormulario } from '../../models/Consulta';
import type { Paciente } from '../../models/Paciente';
import { edadTexto, fechaHoy, horaAhora } from '../../utils/fecha.utils';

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

    const { showSuccessToast, showErrorToast } = useToast();
    const editando = Boolean(location.state?.consultaAEditar);
    const [guardando, setGuardando] = useState(false);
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

    const cargarAntecedentes = (previos?: Antecedentes) => {
        const { perinatales, personales, desarrollo: crecimiento } = previos ?? {};
        const vacunacion: string | Antecedentes['vacunacion'] = previos?.vacunacion;
        if (perinatales) {
            setProductoGestacion(perinatales.productoGestacion ?? '');
            setEdadGestacional(perinatales.edadGestacional ?? '');
            setViaParto(perinatales.viaParto ?? '');
            setPesoNacimiento(perinatales.pesoNacimiento ?? '');
            setTallaNacimiento(perinatales.tallaNacimiento ?? '');
            setApgar(actual => ({ ...actual, ...perinatales.apgar }));
            setChecksComplicaciones(actual => ({ ...actual, ...perinatales.checksComplicaciones }));
            setDescripcionComplicaciones(perinatales.descripcionComplicaciones ?? '');
        }
        if (personales) {
            setEnfermedadesCronicas(actual => ({ ...actual, ...personales.enfermedadesCronicas }));
            if (personales.hospitalizaciones) setHospitalizaciones(personales.hospitalizaciones);
            if (personales.cirugias) setCirugias(personales.cirugias);
            if (personales.alergias) setAlergias(personales.alergias);
            setFamiliares(actual => ({ ...actual, ...personales.familiares }));
            setDescripcionCronicas(personales.descripcionCronicas ?? '');
            setDescripcionOtrasCronicas(personales.descripcionOtrasCronicas ?? '');
        }
        if (typeof vacunacion === 'string') {
            setEstadoVacunacion(vacunacion);
        } else if (vacunacion) {
            setEstadoVacunacion(vacunacion.estado ?? '');
            setVacunasFaltantes((vacunacion.vacunas ?? {}) as Record<string, EstadoVacuna>);
        }
        if (crecimiento) {
            setDesarrollo(actual => ({ ...actual, ...crecimiento.hitos }));
            setAlimentacion(actual => ({ ...actual, ...crecimiento.alimentacion }));
        }
    };

    useEffect(() => {
        const cargarPaciente = async () => {
            const lista = await obtenerPacientes();
            const encontrado = lista.find((p: Paciente) => (p.cedula && String(p.cedula) === String(cedula)) || p.uuidOffline === cedula);
            if (encontrado) {
                setPacienteActual(encontrado);
                const historia = encontrado.historiaClinica || [];
                setBloquearAntecedentes(historia.length > 0);

                // Se parte de los antecedentes ya registrados: al guardar pasan a la ficha del
                // paciente, así que abrirlos en blanco borraría los anteriores.
                const previa: Consulta | undefined = location.state?.consultaAEditar ?? historia[historia.length - 1];
                cargarAntecedentes(previa?.antecedentes ?? encontrado.antecedentes);
            }
        };
        cargarPaciente();

        const consultaEdicion = location.state?.consultaAEditar;
        if (consultaEdicion) {
            // Carga única de la consulta que se va a editar al abrir la pantalla.
             
            setMotivoConsulta(consultaEdicion.motivo || '');
            setEnfermedadActual(consultaEdicion.enfermedadActual || '');
            setSignosVitales({ ...signosVitalesIniciales, ...(consultaEdicion.examenFisico?.vitales || {}) });
            setExamenSegmentario({ ...examenSegmentarioInicial, ...(consultaEdicion.examenFisico?.segmentario || {}) });
            setEvolucionClinica(consultaEdicion.examenFisico?.evolucion || '');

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

    // Al editar, la edad es la que tenía el día en que se lo midió.
    const edadM = edadMesesOMS(pacienteActual?.fechaNacimiento, location.state?.consultaAEditar?.fecha);
    const sexo = pacienteActual?.sexo;
    const peso = parseFloat(signosVitales.peso);
    const talla = parseFloat(signosVitales.talla);

    const edadFormateada = edadTexto(pacienteActual?.fechaNacimiento);

    const resIMC = calcularIMC(peso, talla, edadM, sexo);
    const zP = obtenerZScore('Peso/Edad', peso, edadM, sexo);
    const zT = obtenerZScore('Talla/Edad', talla, edadM, sexo);
    const zI = obtenerZScore('IMC/Edad', imcDe(peso, talla), edadM, sexo);

    const handleGuardar = async () => {
        if (guardando) return;
        if (!diagnosticoPrincipal.cie10) {
            showErrorToast('Falta el diagnóstico principal. Búsquelo y elíjalo de la lista.');
            setTabActiva('diagnostico');
            setTimeout(() => document.getElementById('diagnostico-principal')?.focus());
            return;
        }

        const vitalErroneo = errorEnVitales(signosVitales);
        if (vitalErroneo) {
            showErrorToast(vitalErroneo.mensaje);
            setTabActiva('fisico');
            setTimeout(() => document.getElementById(`vital-${vitalErroneo.id}`)?.focus());
            return;
        }

        setGuardando(true);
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
                examenFisico: { vitales: { ...signosVitales, aspectoGeneral: interpretarGlasgow(Number(signosVitales.glasgow)) }, segmentario: examenSegmentario, evolucion: evolucionClinica, nutricion: { resIMC, zP, zT, zI } },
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

            const exito = location.state?.consultaAEditar
                ? await actualizarConsultaExistente(cedula!, consultaCompleta)
                : await agregarConsulta(cedula!, consultaCompleta);

            if (exito) {
                showSuccessToast('Consulta guardada');
                // Con conexión se envía ya; si falla, queda en la cola y se reintenta.
                if (navigator.onLine) void syncService.syncUp().catch(console.error);
                navigate('/pacientes/consulta');
            } else {
                showErrorToast('No se pudo guardar: el paciente no está en este equipo.');
            }
        } catch (error) {
            console.error('[ERROR] Error al guardar consulta:', error);
            showErrorToast('No se pudo guardar la consulta: ' + (error instanceof Error ? error.message : String(error)));
        } finally {
            setGuardando(false);
        }
    };

    return (
        <div className="consulta">
            <header className="consulta-barra">
                <div className="min-w-0">
                    <h1 className="h4 m-0">{editando ? 'Editar consulta' : 'Nueva consulta'}</h1>
                    <p className="m-0 text-muted">{pacienteActual?.nombres} {pacienteActual?.apellidos}{edadFormateada ? `, ${edadFormateada}` : ''}</p>
                </div>
                <div className="page-header-actions">
                    <button type="button" className="btn btn-light" onClick={() => navigate(-1)}>Cancelar</button>
                    <button type="button" className="btn btn-primary" onClick={handleGuardar} disabled={guardando} id="btn-guardar-todo">{guardando ? 'Guardando…' : 'Guardar consulta'}</button>
                </div>
            </header>

            <AlertaAlergia tiene={alergias.tiene} descripcion={alergias.descripcion} />

            <div>
                <VistaIdentificacion cedula={cedula} paciente={pacienteActual} />

                <SeccionAntecedentes
                    bloquear={bloquearAntecedentes} setBloquear={setBloquearAntecedentes}
                    perinatales={{ productoGestacion, setProductoGestacion, edadGestacional, setEdadGestacional, viaParto, setViaParto, pesoNacimiento, setPesoNacimiento, tallaNacimiento, setTallaNacimiento, apgar, setApgar, checksComplicaciones, setChecksComplicaciones, descripcionComplicaciones, setDescripcionComplicaciones }}
                    personales={{ enfermedadesCronicas, setEnfermedadesCronicas, hospitalizaciones, setHospitalizaciones, cirugias, setCirugias, alergias, setAlergias, familiares, setFamiliares, descripcionCronicas, setDescripcionCronicas, descripcionOtrasCronicas, setDescripcionOtrasCronicas }}
                    inmunizaciones={{ estadoVacunacion, setEstadoVacunacion, vacunasFaltantes, setVacunasFaltantes }}
                    desarrollo={{ desarrollo, setDesarrollo, alimentacion, setAlimentacion }}
                />

                <TabsConsultaActual
                    tabActiva={tabActiva} setTabActiva={setTabActiva}
                    anamnesis={{ motivoConsulta, setMotivoConsulta, enfermedadActual, setEnfermedadActual }}
                    fisico={{ signosVitales, setSignosVitales, examenSegmentario, setExamenSegmentario, zP, zT, zI, resIMC, evolucionClinica, setEvolucionClinica, pacienteActual }}
                    diagnostico={{ diagnosticoPrincipal, setDiagnosticoPrincipal, diagnosticosSecundarios, setDiagnosticosSecundarios, estudiosSolicitados, setEstudiosSolicitados, resultadosExamenes, setResultadosExamenes, planFarmacologico, setPlanFarmacologico, planNoFarmacologico, setPlanNoFarmacologico, pronostico, setPronostico, proximaCita, setProximaCita, referenciaHospital, setReferenciaHospital, motivoReferencia, setMotivoReferencia, handleGuardar }}
                />
            </div>
        </div>
    );
}
