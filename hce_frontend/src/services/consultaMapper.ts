// src/services/consultaMapper.ts
// Mapper para convertir ConsultaDTO del backend al formato del frontend
import type { Consulta, Diagnostico, PlanFarmacologico, PlanNoFarmacologico, ResultadoExamen } from '../models/Consulta';
import { fechaISO, horaISO } from '../utils/fecha.utils';

export interface ConsultaBackend {
    idConsulta: number;
    idPaciente: number;
    fecha: string;
    hora: string;
    motivo: string;
    enfermedadActual: string;
    peso: number;
    talla: number;
    temperatura: number;
    fc: number;
    fr: number;
    spo2: number;
    perimetroCefalico?: number;
    diagnosticoTexto: string;
    tipoDiagnostico: string;
    usuario: string;
    listaPlan?: PlanTerapeuticoDTO[];
    listaEstudios?: EstudioLaboratorioDTO[];
    referenciaHospital?: boolean;
    motivoReferencia?: string;
    jsonCompleto?: Partial<Consulta> & Record<string, unknown>;
}

export interface PlanTerapeuticoDTO {
    id: number;
    medicamento: string;
    dosis: string;
    frecuencia: string;
    duracion: string;
    indicaciones: string;
}

export interface EstudioLaboratorioDTO {
    id: number;
    tipo: string;
    descripcion: string;
    fecha: string;
    resultado: string;
}

/** Lo que se envía al servidor (ConsultaDTO del backend). */
export interface ConsultaParaServidor {
    uuidOffline?: string;
    idPaciente: number | null;
    uuidPaciente: string | null;
    fecha?: string;
    hora?: string;
    motivo: string;
    enfermedadActual: string;
    /** Los signos que no se midieron viajan como null, no como 0. */
    peso: number | null;
    talla: number | null;
    temperatura: number | null;
    fc: number | null;
    fr: number | null;
    spo2: number | null;
    perimetroCefalico: number | null;
    diagnosticoTexto: string;
    tipoDiagnostico: string;
    referenciaHospital: boolean;
    motivoReferencia: string;
    usuario: string;
    jsonCompleto: Partial<Consulta>;
    listaPlan: Array<{ medicamento: string; dosis: string; frecuencia: string; duracion: string; indicaciones: string }>;
    listaEstudios: Array<{ tipo: string; descripcion: string; fecha?: string; resultado: string }>;
}

export function mapConsultaBackendToFrontend(consulta: ConsultaBackend): Consulta {
    const respaldo: Partial<Consulta> = consulta.jsonCompleto ?? {};
    const planFarmacologico = respaldo.diagnostico?.plan?.farmacologico;
    const planNoFarmacologico = respaldo.diagnostico?.plan?.noFarmacologico;
    const referenciaHospital = respaldo.referenciaHospital
        ?? respaldo.diagnostico?.cierre?.referenciaHospital
        ?? consulta.referenciaHospital
        ?? false;
    const motivoReferencia = respaldo.motivoReferencia
        ?? respaldo.diagnostico?.cierre?.motivoReferencia
        ?? consulta.motivoReferencia
        ?? '';

    return {
        ...respaldo,
        id: respaldo.id || `consulta-${consulta.idConsulta}`,
        fecha: respaldo.fecha || consulta.fecha,
        hora: respaldo.hora || consulta.hora,
        motivo: respaldo.motivo || respaldo.motivoConsulta || consulta.motivo,
        motivoConsulta: respaldo.motivoConsulta || respaldo.motivo || consulta.motivo,
        enfermedadActual: respaldo.enfermedadActual || consulta.enfermedadActual,
        examenFisico: respaldo.examenFisico || {
            vitales: {
                peso: consulta.peso,
                talla: consulta.talla,
                temperatura: consulta.temperatura,
                fc: consulta.fc,
                fr: consulta.fr,
                spo2: consulta.spo2,
                perimetroCefalico: consulta.perimetroCefalico
            },
            segmentario: {},
            evolucion: ''
        },
        signosVitales: respaldo.signosVitales || respaldo.examenFisico?.vitales || {
            peso: consulta.peso,
            talla: consulta.talla,
            temperatura: consulta.temperatura,
            fc: consulta.fc,
            fr: consulta.fr,
            spo2: consulta.spo2,
            perimetroCefalico: consulta.perimetroCefalico
        },
        diagnostico: respaldo.diagnostico || {
            principal: {
                cie10: consulta.diagnosticoTexto || '',
                descripcion: consulta.diagnosticoTexto || 'Sin diagnóstico',
                tipo: consulta.tipoDiagnostico === 'DEFINITIVO' ? 'Definitivo' : 'Presuntivo'
            },
            secundarios: [],
            estudios: consulta.listaEstudios?.map(estudio => estudio.descripcion || estudio.tipo) || [],
            resultados: consulta.listaEstudios?.map(estudio => ({
                examen: estudio.descripcion || estudio.tipo,
                tipo: estudio.tipo,
                resultado: estudio.resultado
            })) || [],
            plan: {
                farmacologico: planFarmacologico || {
                    esquema: consulta.listaPlan?.[0]?.medicamento || '',
                    viaVenosa: '',
                    viaOral: ''
                },
                noFarmacologico: planNoFarmacologico || {
                    hidratacion: false,
                    dieta: false,
                    oxigeno: false,
                    fisio: false,
                    otros: consulta.listaPlan?.[0]?.indicaciones || ''
                }
            },
            // Aquí no hay respaldo del diagnóstico: valores por defecto
            pronostico: 'Bueno',
            proximaCita: '',
            cierre: {
                referenciaHospital,
                motivoReferencia
            }
        },
        referenciaHospital,
        motivoReferencia,
        usuario: consulta.usuario,
        sincronizado: true
    };
}

const decimal = (valor: string | number | undefined) => {
    const n = parseFloat(String(valor ?? ''));
    return Number.isNaN(n) ? null : n;
};
const entero = (valor: string | number | undefined) => {
    const n = decimal(valor);
    return n === null ? null : Math.round(n);
};

export function mapConsultaFrontendToBackend(consulta: Partial<Consulta>, idPaciente: number | undefined, uuidPaciente?: string): ConsultaParaServidor {
    // Fecha y hora en el formato que espera el servidor, sea cual sea el formato guardado.
    const fechaServidor = fechaISO(consulta.fecha) ?? consulta.fecha;
    const horaServidor = horaISO(consulta.hora);

    // El formulario los guarda en el examen físico; signosVitales es de consultas antiguas.
    const vitales = consulta.examenFisico?.vitales ?? consulta.signosVitales ?? {};

    const diagnosticoPrincipal: Partial<Diagnostico> = consulta.diagnostico?.principal || {};
    const tipoDiagnostico = diagnosticoPrincipal.tipo === 'Definitivo' ? 'DEFINITIVO' : 'PRESUNTIVO';
    const planFarmacologico: Partial<PlanFarmacologico> = consulta.diagnostico?.plan?.farmacologico || {};
    const planNoFarmacologico: Partial<PlanNoFarmacologico> = consulta.diagnostico?.plan?.noFarmacologico || {};
    const resultados: ResultadoExamen[] = Array.isArray(consulta.diagnostico?.resultados) ? consulta.diagnostico.resultados : [];
    const estudios = consulta.diagnostico?.estudios;
    const estudiosTexto = Array.isArray(estudios) ? estudios.join(', ') : estudios;
    const referenciaHospital = Boolean(consulta.diagnostico?.cierre?.referenciaHospital ?? consulta.referenciaHospital);
    const usuario = consulta.usuario
        || JSON.parse(localStorage.getItem('usuarioLogueado') || '{}')?.username
        || JSON.parse(localStorage.getItem('usuarioLogueado') || '{}')?.usuario
        || 'admin';

    return {
        // El id local de la consulta la identifica en el servidor: reenviarla no la duplica.
        uuidOffline: consulta.id,
        idPaciente: idPaciente ?? null,
        // Permite subir la consulta de un paciente cuyo id del servidor aún no se conoce.
        uuidPaciente: uuidPaciente ?? null,
        fecha: fechaServidor,
        hora: horaServidor,
        motivo: consulta.motivo || consulta.motivoConsulta || 'Sin motivo',
        enfermedadActual: consulta.enfermedadActual || 'Sin enfermedad actual',

        peso: decimal(vitales.peso),
        talla: decimal(vitales.talla),
        temperatura: decimal(vitales.temperatura),
        fc: entero(vitales.fc),
        fr: entero(vitales.fr),
        spo2: entero(vitales.spo2),
        perimetroCefalico: decimal(vitales.perimetroCefalico),

        diagnosticoTexto: [diagnosticoPrincipal.cie10, diagnosticoPrincipal.descripcion].filter(Boolean).join(' - ') || 'Sin diagnóstico',
        tipoDiagnostico,
        referenciaHospital,
        motivoReferencia: referenciaHospital
            ? (consulta.diagnostico?.cierre?.motivoReferencia || consulta.motivoReferencia || '')
            : '',

        usuario,
        jsonCompleto: consulta,

        listaPlan: [
            {
                medicamento: planFarmacologico.esquema || '',
                dosis: '',
                frecuencia: '',
                duracion: '',
                indicaciones: [
                    planFarmacologico.viaVenosa ? `Via venosa: ${planFarmacologico.viaVenosa}` : '',
                    planFarmacologico.viaOral ? `Via oral: ${planFarmacologico.viaOral}` : '',
                    planNoFarmacologico.hidratacion ? 'Hidratacion' : '',
                    planNoFarmacologico.dieta ? 'Dieta' : '',
                    planNoFarmacologico.oxigeno ? 'Oxigeno' : '',
                    planNoFarmacologico.fisio ? 'Fisio' : '',
                    planNoFarmacologico.otros || ''
                ].filter(Boolean).join(' | ')
            }
        ].filter(plan => plan.medicamento || plan.indicaciones),

        listaEstudios: resultados.length > 0
            ? resultados.map((e: ResultadoExamen) => ({
                tipo: e.tipo || 'General',
                descripcion: e.examen || estudiosTexto || 'Estudio',
                fecha: fechaISO(e.fecha) ?? fechaServidor,
                resultado: e.resultado || ''
            }))
            : (typeof estudiosTexto === 'string' && estudiosTexto.trim()
                ? [{
                    tipo: 'General',
                    descripcion: estudiosTexto.trim(),
                    fecha: fechaServidor,
                    resultado: ''
                }]
                : [])
    };
}
