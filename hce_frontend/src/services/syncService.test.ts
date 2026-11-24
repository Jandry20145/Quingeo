import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db, dbHelpers } from '../db/db'
import type { Paciente } from '../models/Paciente'
import { actualizarConsultaExistente, actualizarPaciente, agregarConsulta, buscarPacientePorCedula, idRutaPaciente, nombreResponsable } from './dbPacienteService'
import { syncService } from './syncService'

type Respuesta = { status: number; body?: unknown }
type Llamada = { url: string; body?: { type: string; entity: string; data: Record<string, unknown> } }

const UUID_PACIENTE = 'aaaaaaaa-0000-4000-8000-000000000001'
const UUID_CONSULTA = 'cccccccc-0000-4000-8000-000000000001'

let llamadas: Llamada[] = []

/** Simula el servidor: cada petición recibe la respuesta que devuelva `responder`. */
function simularServidor(responder: (llamada: Llamada) => Respuesta) {
  llamadas = []
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    const llamada: Llamada = { url, body: init?.body ? JSON.parse(String(init.body)) : undefined }
    llamadas.push(llamada)
    const { status, body } = responder(llamada)
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => body ?? [],
    } as Response
  }))
}

function pacienteLocal(extra: Partial<Paciente> = {}): Paciente {
  return {
    id: UUID_PACIENTE,
    uuidOffline: UUID_PACIENTE,
    cedula: '1710034065',
    nombres: 'Ana María',
    apellidos: 'Prueba Uno',
    fechaNacimiento: '2022-03-15',
    sexo: 'Femenino',
    historiaClinica: [],
    ...extra,
  }
}

function consultaLocal(extra: Record<string, unknown> = {}) {
  return {
    id: UUID_CONSULTA,
    fecha: '5/3/2026',
    hora: '09:30',
    motivo: 'Fiebre',
    enfermedadActual: 'Tres días de evolución',
    usuario: 'medico.prueba',
    signosVitales: { peso: '15.2', talla: '98' },
    diagnostico: { principal: { cie10: 'J00', descripcion: 'Rinofaringitis aguda', tipo: 'Definitivo' as const } },
    ...extra,
  }
}

const subidas = () => llamadas.filter(l => l.url.endsWith('/sync/up'))

beforeEach(async () => {
  vi.stubGlobal('navigator', { onLine: true })
  vi.stubGlobal('window', { alert: vi.fn(), location: { replace: vi.fn() } })
  // Sin esperas entre reintentos durante los tests.
  ;(syncService as unknown as { retryDelaysMs: number[] }).retryDelaysMs = [0, 0, 0]
  await Promise.all([db.pacientes.clear(), db.syncQueue.clear(), db.metadata.clear(), db.catalogos.clear()])
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('subida de cambios', () => {
  it('envía paciente y consulta en orden, con sus identificadores locales', async () => {
    await dbHelpers.savePaciente(pacienteLocal())
    await dbHelpers.addToSyncQueue({ entity: 'paciente', type: 'CREATE', data: pacienteLocal() })
    await agregarConsulta('1710034065', consultaLocal())
    simularServidor(({ body }) => body?.entity === 'paciente'
      ? { status: 200, body: [{ uuidOffline: UUID_PACIENTE, newId: 42, entityType: 'paciente' }] }
      : { status: 200, body: [{ uuidOffline: UUID_CONSULTA, newId: 7, entityType: 'consulta' }] })

    await syncService.syncUp()

    const [paciente, consulta] = subidas().map(l => l.body!)
    expect(paciente).toMatchObject({ entity: 'paciente', type: 'CREATE' })
    expect(paciente.data).toMatchObject({ uuidOffline: UUID_PACIENTE, primerNombre: 'Ana', apellidoPaterno: 'Prueba' })
    expect(consulta).toMatchObject({ entity: 'consulta', type: 'CREATE' })
    expect(consulta.data).toMatchObject({ uuidOffline: UUID_CONSULTA, uuidPaciente: UUID_PACIENTE, fecha: '2026-03-05' })
    expect((await db.pacientes.get(UUID_PACIENTE))?.idPaciente).toBe(42)
    expect(await db.syncQueue.count()).toBe(0)
  })

  it('un rechazo del servidor marca el cambio y continúa con los siguientes', async () => {
    await dbHelpers.savePaciente(pacienteLocal({ idPaciente: 42 }))
    await dbHelpers.addToSyncQueue({ entity: 'paciente', type: 'UPDATE', data: pacienteLocal() })
    await agregarConsulta('1710034065', consultaLocal())
    simularServidor(({ body }) => body?.entity === 'paciente'
      ? { status: 400, body: { message: 'Cédula ecuatoriana inválida' } }
      : { status: 200 })

    await syncService.syncUp()

    const rechazados = await dbHelpers.getRejectedSyncItems()
    expect(rechazados).toHaveLength(1)
    expect(rechazados[0]).toMatchObject({ entity: 'paciente', lastError: 'Cédula ecuatoriana inválida' })
    expect(subidas()).toHaveLength(2)
    expect(await dbHelpers.getPendingSyncItems()).toHaveLength(0)
    expect((await syncService.getStatus()).failedChanges).toBe(1)
  })

  it('un fallo temporal detiene la pasada y deja los cambios pendientes en orden', async () => {
    await dbHelpers.savePaciente(pacienteLocal())
    await dbHelpers.addToSyncQueue({ entity: 'paciente', type: 'CREATE', data: pacienteLocal() })
    await agregarConsulta('1710034065', consultaLocal())
    simularServidor(() => ({ status: 503 }))

    await syncService.syncUp()

    const pendientes = await dbHelpers.getPendingSyncItems()
    expect(pendientes.map(p => p.entity)).toEqual(['paciente', 'consulta'])
    expect(pendientes[0].retries).toBe(1)
    // Solo se intentó el primero (con sus reintentos); la consulta no se adelantó.
    expect(subidas().every(l => l.body?.entity === 'paciente')).toBe(true)
    expect(subidas()).toHaveLength(4)
  })

  it('una sesión expirada no descarta los cambios', async () => {
    await dbHelpers.savePaciente(pacienteLocal())
    await agregarConsulta('1710034065', consultaLocal())
    simularServidor(() => ({ status: 403 }))

    await syncService.syncUp()

    expect(await dbHelpers.getPendingSyncItems()).toHaveLength(1)
  })
})

describe('ediciones locales', () => {
  it('editar una consulta ya sincronizada encola una actualización', async () => {
    await dbHelpers.savePaciente(pacienteLocal({ idPaciente: 42, historiaClinica: [consultaLocal()] }))

    await actualizarConsultaExistente('1710034065', consultaLocal({ motivo: 'Motivo corregido' }))

    const pendientes = await dbHelpers.getPendingSyncItems()
    expect(pendientes).toHaveLength(1)
    expect(pendientes[0]).toMatchObject({ entity: 'consulta', type: 'UPDATE' })
    expect(pendientes[0].data.consulta.motivo).toBe('Motivo corregido')
  })

  it('editar una consulta aún sin subir actualiza el cambio pendiente en lugar de añadir otro', async () => {
    await dbHelpers.savePaciente(pacienteLocal())
    await agregarConsulta('1710034065', consultaLocal())

    await actualizarConsultaExistente('1710034065', consultaLocal({ motivo: 'Motivo corregido' }))

    const pendientes = await dbHelpers.getPendingSyncItems()
    expect(pendientes).toHaveLength(1)
    expect(pendientes[0]).toMatchObject({ entity: 'consulta', type: 'CREATE' })
    expect(pendientes[0].data.consulta.motivo).toBe('Motivo corregido')
  })

  it('editar un paciente lo guarda y encola la actualización', async () => {
    await dbHelpers.savePaciente(pacienteLocal({ idPaciente: 42 }))

    await actualizarPaciente(pacienteLocal({ idPaciente: 42, nombres: 'Mariana' }))

    expect((await db.pacientes.get(UUID_PACIENTE))?.nombres).toBe('Mariana')
    const pendientes = await dbHelpers.getPendingSyncItems()
    expect(pendientes).toHaveLength(1)
    expect(pendientes[0]).toMatchObject({ entity: 'paciente', type: 'UPDATE' })
  })
})

describe('cambios rechazados', () => {
  it('corregir el registro vuelve a poner en cola el cambio rechazado', async () => {
    await dbHelpers.savePaciente(pacienteLocal({ cedula: '1710034066' }))
    await dbHelpers.addToSyncQueue({ entity: 'paciente', type: 'CREATE', data: pacienteLocal({ cedula: '1710034066' }) })
    simularServidor(() => ({ status: 400, body: { message: 'Cédula ecuatoriana inválida' } }))
    await syncService.syncUp()
    expect((await syncService.getStatus()).failedChanges).toBe(1)

    await actualizarPaciente(pacienteLocal({ cedula: '1710034065' }))

    const pendientes = await dbHelpers.getPendingSyncItems()
    expect(await dbHelpers.getRejectedSyncItems()).toHaveLength(0)
    expect(pendientes).toHaveLength(1)
    expect(pendientes[0]).toMatchObject({ entity: 'paciente', type: 'CREATE' })
    expect(pendientes[0].data.cedula).toBe('1710034065')
  })
})

describe('pacientes sin cédula', () => {
  it('se abren y reciben consultas por su identificador local', async () => {
    await dbHelpers.savePaciente(pacienteLocal({ cedula: '' }))
    const id = idRutaPaciente(await db.pacientes.get(UUID_PACIENTE) as Paciente)
    expect(id).toBe(UUID_PACIENTE)

    expect((await buscarPacientePorCedula(id))?.uuidOffline).toBe(UUID_PACIENTE)
    expect(await agregarConsulta(id, consultaLocal())).toBe(true)
    expect((await db.pacientes.get(UUID_PACIENTE))?.historiaClinica).toHaveLength(1)
  })

  it('con cédula, la ruta sigue usando la cédula', () => {
    expect(idRutaPaciente({ cedula: '1710034065', uuidOffline: UUID_PACIENTE })).toBe('1710034065')
  })
})

describe('nombre del responsable', () => {
  it('usa las partes guardadas por separado', () => {
    expect(nombreResponsable({ nombreResponsable: 'Rosa Pérez', primerNombre: 'Rosa', primerApellido: 'Pérez' }))
      .toEqual({ primerNombre: 'Rosa', segundoNombre: '', primerApellido: 'Pérez', segundoApellido: '' })
  })

  it('reparte el nombre completo según el número de palabras', () => {
    expect(nombreResponsable({ nombreResponsable: 'Rosa Pérez' }))
      .toEqual({ primerNombre: 'Rosa', segundoNombre: '', primerApellido: 'Pérez', segundoApellido: '' })
    expect(nombreResponsable({ nombreResponsable: 'Rosa Pérez Lema' }))
      .toEqual({ primerNombre: 'Rosa', segundoNombre: '', primerApellido: 'Pérez', segundoApellido: 'Lema' })
    expect(nombreResponsable({ nombreResponsable: 'Rosa María Pérez Lema' }))
      .toEqual({ primerNombre: 'Rosa', segundoNombre: 'María', primerApellido: 'Pérez', segundoApellido: 'Lema' })
  })
})

describe('descarga', () => {
  const pacienteServidor = {
    idPaciente: 42,
    uuidOffline: UUID_PACIENTE,
    cedula: '1710034065',
    primerNombre: 'Ana',
    segundoNombre: 'María',
    apellidoPaterno: 'Prueba',
    apellidoMaterno: 'Uno',
  }
  const consultaServidor = (motivo: string) => ({
    idConsulta: 7,
    idPaciente: 42,
    uuidOffline: UUID_CONSULTA,
    motivo,
    jsonCompleto: consultaLocal({ motivo }),
  })

  it('la primera descarga es completa y las siguientes piden solo los cambios', async () => {
    simularServidor(() => ({
      status: 200,
      body: { pacientes: [pacienteServidor], consultas: [], catalogos: [{ tipo: 'sexo', codigo: 'F', nombre: 'Femenino' }], serverTime: '2026-06-15T10:00:00' },
    }))

    await syncService.syncDown()
    await syncService.syncDown()

    expect(llamadas[0].url.endsWith('/sync/down')).toBe(true)
    expect(llamadas[1].url).toContain('/sync/down?since=2026-06-15T10%3A00%3A00')
  })

  it('una descarga incremental sin catálogos no borra los catálogos locales', async () => {
    await db.catalogos.add({ tipo: 'sexo', codigo: 'F', nombre: 'Femenino' })
    simularServidor(() => ({ status: 200, body: { pacientes: [], consultas: [], catalogos: null, incremental: true } }))

    await syncService.syncDown()

    expect(await db.catalogos.count()).toBe(1)
  })

  it('actualizar un paciente desde el servidor conserva sus consultas locales', async () => {
    await dbHelpers.savePaciente(pacienteLocal({ idPaciente: 42, historiaClinica: [consultaLocal()] }))
    simularServidor(() => ({ status: 200, body: { pacientes: [{ ...pacienteServidor, primerNombre: 'Mariana' }], consultas: [] } }))

    await syncService.syncDown()

    const local = await db.pacientes.get(UUID_PACIENTE)
    expect(local?.nombres).toBe('Mariana María')
    expect(local?.historiaClinica).toHaveLength(1)
  })

  it('una consulta editada en otro equipo reemplaza a la local sin duplicarla', async () => {
    await dbHelpers.savePaciente(pacienteLocal({ idPaciente: 42, historiaClinica: [consultaLocal()] }))
    simularServidor(() => ({ status: 200, body: { pacientes: [], consultas: [consultaServidor('Editada en otro equipo')] } }))

    await syncService.syncDown()

    const historia = (await db.pacientes.get(UUID_PACIENTE))?.historiaClinica
    expect(historia).toHaveLength(1)
    expect(historia?.[0].motivo).toBe('Editada en otro equipo')
  })

  it('no pisa una consulta con cambios locales pendientes de subir', async () => {
    await dbHelpers.savePaciente(pacienteLocal({ idPaciente: 42, historiaClinica: [consultaLocal()] }))
    await actualizarConsultaExistente('1710034065', consultaLocal({ motivo: 'Edición local' }))
    simularServidor(() => ({ status: 200, body: { pacientes: [], consultas: [consultaServidor('Versión del servidor')] } }))

    await syncService.syncDown()

    const historia = (await db.pacientes.get(UUID_PACIENTE))?.historiaClinica
    expect(historia?.[0].motivo).toBe('Edición local')
  })
})
