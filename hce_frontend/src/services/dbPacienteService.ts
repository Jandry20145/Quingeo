import { db, dbHelpers } from '../db/db';
import type { CatalogoItem } from '../db/db';
import type { Filiacion, Paciente } from '../models/Paciente';
import { API_BASE_URL, getUsuarioActual, handleUnauthorized } from './authSession';
import { partirNombre } from '../utils/nombres.utils';
import type { Consulta } from '../models/Consulta';

type PacienteBackendPayload = {
    idPaciente?: number;
    apellidoPaterno: string;
    apellidoMaterno: string;
    primerNombre: string;
    segundoNombre: string;
    cedula: string;
    tipoIdentificacion?: string;
    tipoSangre?: string;
    anioEscolar?: string | null;
    fechaNacimiento?: string;
    sexo?: string;
    idGrupoEtnico?: number;
    idParroquia?: number;
    idPrqCanton?: number;
    idPrqCntProvincia?: number;
    usuario?: string;
    uuidOffline: string;
    origin: string;
    tutor?: {
        primerNombre: string;
        segundoNombre: string;
        primerApellido: string;
        segundoApellido: string;
        parentesco?: string;
        telefono?: string;
        nivelEducativo?: string;
        direccion?: string;
        idParroquia?: number;
        provincia?: number;
        canton?: number;
    };
};

/**
 * Nombre del responsable en sus cuatro partes. Usa las partes guardadas por separado; si
 * solo hay el nombre completo, lo reparte según el número de palabras:
 * "Rosa Pérez" → nombre y apellido; "Rosa Pérez Lema" → nombre y dos apellidos;
 * "Rosa María Pérez Lema" → dos nombres y dos apellidos.
 */
export function nombreResponsable(filiacion?: Filiacion | null) {
    if (filiacion?.primerNombre || filiacion?.primerApellido) {
        return {
            primerNombre: filiacion.primerNombre ?? '',
            segundoNombre: filiacion.segundoNombre ?? '',
            primerApellido: filiacion.primerApellido ?? '',
            segundoApellido: filiacion.segundoApellido ?? ''
        };
    }
    const parts = filiacion?.nombreResponsable?.trim().split(/\s+/).filter(Boolean) ?? [];
    if (parts.length <= 2) {
        return { primerNombre: parts[0] ?? '', segundoNombre: '', primerApellido: parts[1] ?? '', segundoApellido: '' };
    }
    if (parts.length === 3) {
        return { primerNombre: parts[0], segundoNombre: '', primerApellido: parts[1], segundoApellido: parts[2] };
    }
    return { primerNombre: parts[0], segundoNombre: parts[1], primerApellido: parts[2], segundoApellido: parts.slice(3).join(' ') };
}

async function findCatalogoByNombre(tipo: string, nombre?: string, parentId?: number): Promise<CatalogoItem | undefined> {
    if (!nombre) return undefined;

    const catalogos = await db.catalogos.where('tipo').equals(tipo).toArray();
    return catalogos.find((item) => {
        const sameName = item.nombre.trim().toLowerCase() === nombre.trim().toLowerCase();
        const sameParent = parentId === undefined || Number(item.parentId) === Number(parentId);
        return sameName && sameParent;
    });
}

export async function mapPacienteFrontendToBackend(paciente: Paciente): Promise<PacienteBackendPayload> {
    const nombres = partirNombre(paciente.nombres);
    const apellidos = partirNombre(paciente.apellidos);
    const tutor = nombreResponsable(paciente.filiacion);

    const provincia = await findCatalogoByNombre('provincia', paciente.provincia);
    const canton = await findCatalogoByNombre('canton', paciente.canton, provincia ? Number(provincia.codigo) : undefined);
    const parroquia = await findCatalogoByNombre('parroquia', paciente.parroquia, canton ? Number(canton.codigo) : undefined);
    const grupoEtnico = await findCatalogoByNombre('etnia', paciente.grupoEtnico);

    const provinciaTutor = await findCatalogoByNombre('provincia', paciente.filiacion?.provincia);
    const cantonTutor = await findCatalogoByNombre('canton', paciente.filiacion?.canton, provinciaTutor ? Number(provinciaTutor.codigo) : undefined);
    const parroquiaTutor = await findCatalogoByNombre('parroquia', paciente.filiacion?.parroquia, cantonTutor ? Number(cantonTutor.codigo) : undefined);

    return {
        idPaciente: paciente.idPaciente,
        apellidoPaterno: paciente.apellidoPaterno ?? apellidos.primero,
        apellidoMaterno: paciente.apellidoMaterno ?? apellidos.segundo,
        primerNombre: paciente.primerNombre ?? nombres.primero,
        segundoNombre: paciente.segundoNombre ?? nombres.segundo,
        cedula: paciente.cedula,
        tipoIdentificacion: paciente.tipoIdentificacion || 'CEDULA',
        anioEscolar: paciente.anioEscolar || null,
        tipoSangre: paciente.tipoSangre,
        fechaNacimiento: paciente.fechaNacimiento,
        sexo: paciente.sexo,
        idGrupoEtnico: grupoEtnico?.codigo ? Number(grupoEtnico.codigo) : undefined,
        idParroquia: parroquia?.codigo ? Number(parroquia.codigo) : undefined,
        idPrqCanton: canton?.codigo ? Number(canton.codigo) : undefined,
        idPrqCntProvincia: provincia?.codigo ? Number(provincia.codigo) : undefined,
        usuario: getUsuarioActual()?.username,
        uuidOffline: paciente.uuidOffline!,
        origin: 'frontend',
        tutor: paciente.filiacion ? {
            primerNombre: tutor.primerNombre,
            segundoNombre: tutor.segundoNombre,
            primerApellido: tutor.primerApellido,
            segundoApellido: tutor.segundoApellido,
            parentesco: paciente.filiacion.parentesco,
            telefono: paciente.filiacion.telefonoContacto,
            nivelEducativo: paciente.filiacion.nivelEducativoResponsable,
            direccion: paciente.filiacion.domicilioActual,
            idParroquia: parroquiaTutor?.codigo ? Number(parroquiaTutor.codigo) : undefined,
            provincia: provinciaTutor?.codigo ? Number(provinciaTutor.codigo) : undefined,
            canton: cantonTutor?.codigo ? Number(cantonTutor.codigo) : undefined
        } : undefined
    };
}

async function postPacienteToBackend(paciente: Paciente): Promise<number | undefined> {
    const pacienteParaBackend = await mapPacienteFrontendToBackend(paciente);
    const response = await fetch(`${API_BASE_URL}/sync/up`, {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            entity: 'paciente',
            type: 'CREATE',
            data: pacienteParaBackend
        })
    });

    if (response.status === 401 || response.status === 403) {
        handleUnauthorized();
        return undefined;
    }

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Error al guardar en servidor (${response.status}): ${errorText || response.statusText}`);
    }

    const mappings = await response.json();
    if (!Array.isArray(mappings)) return undefined;

    const mapping = (mappings as Array<{ uuidOffline?: string; newId?: number }>).find(item => item.uuidOffline === paciente.uuidOffline);
    return mapping?.newId;
}

export async function obtenerPacientes(): Promise<Paciente[]> {
    return dbHelpers.getAllPacientes();
}

/** Identificador de un paciente en las rutas: su cédula o, si no tiene, su UUID local. */
export function idRutaPaciente(paciente: Pick<Paciente, 'cedula' | 'uuidOffline'>): string {
    return paciente.cedula || paciente.uuidOffline || '';
}

export async function buscarPacientePorCedula(identificador: string): Promise<Paciente | undefined> {
    return dbHelpers.getPaciente(identificador);
}

export async function registrarPaciente(paciente: Paciente): Promise<Paciente> {
    // Sin cédula no hay con qué comparar: dos pacientes sin documento son distintos.
    const existente = paciente.cedula ? await dbHelpers.getPacienteByCedula(paciente.cedula) : undefined;
    if (existente) {
        throw new Error('El paciente ya está registrado');
    }

    const pacienteParaGuardar: Paciente = {
        ...paciente,
        uuidOffline: paciente.uuidOffline || paciente.id || crypto.randomUUID(),
        historiaClinica: paciente.historiaClinica || []
    };

    if (navigator.onLine) {
        try {
            const newId = await postPacienteToBackend(pacienteParaGuardar);
            if (newId) {
                pacienteParaGuardar.idPaciente = newId;
            }
            await dbHelpers.savePaciente(pacienteParaGuardar);
            return pacienteParaGuardar;
        } catch (error) {
            console.error('[dbPacienteService] Error registrando online. Se guarda pendiente para sync:', error);
        }
    }

    await dbHelpers.savePaciente(pacienteParaGuardar);
    await dbHelpers.addToSyncQueue({
        entity: 'paciente',
        type: 'CREATE',
        data: pacienteParaGuardar
    });

    return pacienteParaGuardar;
}

export async function agregarConsulta(cedula: string, nuevaConsulta: Consulta): Promise<boolean> {
    const paciente = await dbHelpers.getPaciente(cedula);
    if (!paciente) return false;

    const historiaClinica = Array.isArray(paciente.historiaClinica) ? [...paciente.historiaClinica] : [];
    historiaClinica.push(nuevaConsulta);

    await dbHelpers.savePaciente({
        ...paciente,
        antecedentes: nuevaConsulta.antecedentes,
        historiaClinica
    });

    await dbHelpers.addToSyncQueue({
        entity: 'consulta',
        type: 'CREATE',
        data: {
            cedula,
            uuidPaciente: paciente.uuidOffline,
            consulta: nuevaConsulta
        }
    });

    return true;
}

export async function actualizarConsultaExistente(cedula: string, consultaEditada: Consulta): Promise<boolean> {
    const paciente = await dbHelpers.getPaciente(cedula);
    if (!paciente || !Array.isArray(paciente.historiaClinica)) return false;

    const index = paciente.historiaClinica.findIndex(consulta => consulta.id === consultaEditada.id);
    if (index === -1) return false;

    const historiaClinica = [...paciente.historiaClinica];
    historiaClinica[index] = consultaEditada;

    await dbHelpers.savePaciente({
        ...paciente,
        antecedentes: consultaEditada.antecedentes,
        historiaClinica
    });

    // La edición también debe llegar al servidor. Si la consulta aún tiene un cambio sin
    // subir, basta con actualizar ese cambio; si no, se encola una actualización.
    const pendiente = await dbHelpers.findPendingItem('consulta', data => data?.consulta?.id === consultaEditada.id);
    if (pendiente) {
        await dbHelpers.updateSyncItemData(pendiente.id!, { ...pendiente.data, consulta: consultaEditada });
    } else {
        await dbHelpers.addToSyncQueue({
            entity: 'consulta',
            type: 'UPDATE',
            data: {
                cedula,
                uuidPaciente: paciente.uuidOffline,
                consulta: consultaEditada
            }
        });
    }

    return true;
}

/** Guarda los cambios de un paciente ya registrado y los encola para subirlos. */
export async function actualizarPaciente(paciente: Paciente): Promise<Paciente> {
    if (!paciente.uuidOffline) {
        throw new Error('El paciente no tiene identificador local');
    }
    const existente = await db.pacientes.get(paciente.uuidOffline);
    if (!existente) {
        throw new Error('El paciente no existe en este equipo');
    }
    if (paciente.cedula && paciente.cedula !== existente.cedula) {
        const otro = await dbHelpers.getPacienteByCedula(paciente.cedula);
        if (otro && otro.uuidOffline !== paciente.uuidOffline) {
            throw new Error('Ya existe otro paciente con esa cédula');
        }
    }

    const actualizado: Paciente = { ...existente, ...paciente };
    await dbHelpers.savePaciente(actualizado);

    const pendiente = await dbHelpers.findPendingItem('paciente', data => data?.uuidOffline === paciente.uuidOffline);
    if (pendiente) {
        await dbHelpers.updateSyncItemData(pendiente.id!, actualizado);
    } else {
        await dbHelpers.addToSyncQueue({ entity: 'paciente', type: 'UPDATE', data: actualizado });
    }

    return actualizado;
}
