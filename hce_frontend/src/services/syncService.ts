// src/services/syncService.ts
// Sincronización bidireccional con el backend.
//
// Reglas:
//  - Subida: la cola se envía en orden. Un fallo temporal (red, error 5xx) detiene la
//    pasada para no adelantar cambios que dependen de uno anterior; se reintenta después.
//    Un rechazo del servidor (4xx) marca el cambio como "rechazado" y se sigue con el resto.
//  - El servidor identifica pacientes y consultas por su UUID local, así que reenviar un
//    cambio nunca lo duplica.
//  - Descarga: tras la primera vez solo se piden los cambios desde la última descarga.
//    Lo que tiene un cambio local pendiente de subir no se pisa.

import { db, dbHelpers, type SyncQueueItem } from '../db/db';
import { mapConsultaFrontendToBackend, mapConsultaBackendToFrontend } from './consultaMapper';
import { mapPacienteFrontendToBackend } from './dbPacienteService';
import type { Paciente } from '../models/Paciente';
import { API_BASE_URL, getUsuarioActual, handleUnauthorized } from './authSession';

export interface SyncStatus {
    lastSync: number | null;
    syncing: boolean;
    pendingChanges: number;
    /** Cambios que el servidor rechazó y necesitan revisión manual. */
    failedChanges: number;
    online: boolean;
}

type ToastCallback = (message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;

type ResultadoEnvio =
    | { tipo: 'ok'; mappings: unknown }
    | { tipo: 'sesion' }
    | { tipo: 'rechazado'; detalle: string }
    | { tipo: 'temporal'; detalle: string };

class SyncService {
    private syncInProgress = false;
    private listeners: Array<(status: SyncStatus) => void> = [];
    private toastCallback: ToastCallback | null = null;

    private readonly retryDelaysMs = [1000, 2000, 4000];

    setToastCallback(callback: ToastCallback) {
        this.toastCallback = callback;
    }

    private showToast(message: string, type?: 'info' | 'success' | 'warning' | 'error') {
        if (this.toastCallback) {
            this.toastCallback(message, type);
        }
    }

    private async wait(ms: number): Promise<void> {
        await new Promise(resolve => setTimeout(resolve, ms));
    }

    async getStatus(): Promise<SyncStatus> {
        const lastSync = await dbHelpers.getMetadata<number>('lastSyncTimestamp');
        const pendingItems = await dbHelpers.getPendingSyncItems();
        const rejectedItems = await dbHelpers.getRejectedSyncItems();

        return {
            lastSync: lastSync || null,
            syncing: this.syncInProgress,
            pendingChanges: pendingItems.length,
            failedChanges: rejectedItems.length,
            online: navigator.onLine
        };
    }

    subscribe(callback: (status: SyncStatus) => void): () => void {
        this.listeners.push(callback);
        return () => {
            this.listeners = this.listeners.filter(l => l !== callback);
        };
    }

    private async notifyListeners() {
        const status = await this.getStatus();
        this.listeners.forEach(listener => listener(status));
    }

    // ------------------------------------------------------------------
    // Descarga
    // ------------------------------------------------------------------

    async syncDown(): Promise<void> {
        if (!navigator.onLine) return;

        try {
            this.syncInProgress = true;
            await this.notifyListeners();
            this.showToast('Descargando datos del servidor…', 'info');

            // Descarga incremental solo si ya hay datos locales sobre los que aplicarla.
            const desde = (await db.pacientes.count()) > 0
                ? await dbHelpers.getMetadata<string>('serverSyncTime')
                : undefined;
            const url = desde
                ? `${API_BASE_URL}/sync/down?since=${encodeURIComponent(desde)}`
                : `${API_BASE_URL}/sync/down`;

            const response = await fetch(url, { credentials: 'include' });
            if (response.status === 401 || response.status === 403) {
                this.showToast('Sesion expirada. Inicie sesion nuevamente.', 'warning');
                handleUnauthorized();
                return;
            }
            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const data = await response.json();
            const pendingItems = await dbHelpers.getPendingSyncItems();

            if (Array.isArray(data.pacientes)) {
                await this.aplicarPacientes(data.pacientes, pendingItems);
            }

            if (Array.isArray(data.catalogos) && data.catalogos.length > 0) {
                await db.transaction('rw', db.catalogos, async () => {
                    await db.catalogos.clear();
                    await db.catalogos.bulkPut(data.catalogos);
                });
            }

            if (Array.isArray(data.consultas)) {
                await this.aplicarConsultas(data.consultas, pendingItems);
            }

            if (data.serverTime) {
                await dbHelpers.setMetadata('serverSyncTime', data.serverTime);
            }
            await dbHelpers.setMetadata('lastSyncTimestamp', Date.now());
            this.showToast('Datos actualizados', 'success');
        } catch (error) {
            console.error('[SyncService] Error sync down:', error);
            this.showToast('No se pudieron descargar los datos', 'error');
        } finally {
            this.syncInProgress = false;
            await this.notifyListeners();
        }
    }

    private async aplicarPacientes(recibidos: Paciente[], pendingItems: SyncQueueItem[]) {
        const pendientes = pendingItems.filter(item => item.entity === 'paciente');
        const cedulasPendientes = new Set(pendientes.map(item => item.data?.cedula).filter(Boolean));
        const uuidsPendientes = new Set(pendientes.map(item => item.data?.uuidOffline).filter(Boolean));

        const locales = await db.pacientes.toArray();
        const localPorUuid = new Map(locales.map(lp => [lp.uuidOffline, lp]));
        const localPorCedula = new Map(locales.filter(lp => lp.cedula).map(lp => [lp.cedula, lp]));
        const localPorId = new Map(locales.filter(lp => lp.idPaciente).map(lp => [lp.idPaciente, lp]));

        const vistos = new Set<string>();
        const paraGuardar: Paciente[] = [];

        for (const p of recibidos) {
            const clave = p.uuidOffline || p.cedula;
            if (!clave || vistos.has(clave)) continue;
            vistos.add(clave);

            // Tiene una edición local sin subir: gana la local hasta que se sincronice.
            if ((p.cedula && cedulasPendientes.has(p.cedula)) || (p.uuidOffline && uuidsPendientes.has(p.uuidOffline))) {
                continue;
            }

            const local = (p.uuidOffline && localPorUuid.get(p.uuidOffline))
                || (p.idPaciente && localPorId.get(p.idPaciente))
                || (p.cedula && localPorCedula.get(p.cedula))
                || undefined;

            const nombres = [p.primerNombre, p.segundoNombre].filter(Boolean).join(' ').trim();
            const apellidos = [p.apellidoPaterno, p.apellidoMaterno].filter(Boolean).join(' ').trim();

            let filiacion = local?.filiacion ?? null;
            if (p.tutor) {
                filiacion = {
                    ...(local?.filiacion ?? {}),
                    nombreResponsable: [p.tutor.primerNombre, p.tutor.segundoNombre, p.tutor.primerApellido, p.tutor.segundoApellido].filter(Boolean).join(' ').trim(),
                    primerNombre: p.tutor.primerNombre ?? '',
                    segundoNombre: p.tutor.segundoNombre ?? '',
                    primerApellido: p.tutor.primerApellido ?? '',
                    segundoApellido: p.tutor.segundoApellido ?? '',
                    parentesco: p.tutor.parentesco,
                    telefonoContacto: p.tutor.telefono,
                    domicilioActual: p.tutor.direccion
                };
            }

            // Se parte del registro local para conservar lo que el servidor no envía
            // (consultas ya descargadas, antecedentes, nombres de provincia, etc.).
            paraGuardar.push({
                ...(local ?? {}),
                ...p,
                nombres,
                apellidos,
                filiacion,
                historiaClinica: local?.historiaClinica ?? [],
                antecedentes: local?.antecedentes,
                uuidOffline: local?.uuidOffline || p.uuidOffline || p.idPaciente?.toString() || crypto.randomUUID()
            } as Paciente);
        }

        if (paraGuardar.length > 0) {
            await db.transaction('rw', db.pacientes, async () => {
                await db.pacientes.bulkPut(paraGuardar);
            });
        }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private async aplicarConsultas(recibidas: any[], pendingItems: SyncQueueItem[]) {
        const consultasPendientes = new Set(
            pendingItems
                .filter(item => item.entity === 'consulta')
                .map(item => item.data?.consulta?.id)
                .filter(Boolean)
        );

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const porPaciente = new Map<number, any[]>();
        for (const c of recibidas) {
            if (c?.idPaciente == null) continue;
            const lista = porPaciente.get(c.idPaciente) ?? [];
            lista.push(c);
            porPaciente.set(c.idPaciente, lista);
        }

        for (const [idPaciente, consultas] of porPaciente) {
            const paciente = await db.pacientes.where('idPaciente').equals(idPaciente).first();
            if (!paciente) continue;

            const historia = Array.isArray(paciente.historiaClinica) ? [...paciente.historiaClinica] : [];
            let cambio = false;

            for (const c of consultas) {
                const consultaFE = mapConsultaBackendToFrontend(c);
                if (consultasPendientes.has(consultaFE.id)) continue;

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const indice = historia.findIndex((existente: any) => existente.id === consultaFE.id);
                if (indice === -1) {
                    historia.push(consultaFE);
                } else {
                    historia[indice] = consultaFE;
                }
                cambio = true;
            }

            if (cambio) {
                await db.pacientes.put({ ...paciente, historiaClinica: historia });
            }
        }
    }

    // ------------------------------------------------------------------
    // Subida
    // ------------------------------------------------------------------

    async syncUp(): Promise<void> {
        if (!navigator.onLine) return;
        const pendingItems = await dbHelpers.getPendingSyncItems();
        if (pendingItems.length === 0) return;

        let rechazados = 0;
        let detenido = false;

        try {
            this.syncInProgress = true;
            await this.notifyListeners();

            for (const item of pendingItems) {
                const payload = await this.prepararEnvio(item);
                if (!payload) {
                    await dbHelpers.markAsRejected(item.id!, 'El paciente de este cambio ya no existe en este equipo');
                    rechazados++;
                    continue;
                }

                const resultado = await this.enviar({ type: item.type, entity: item.entity, data: payload });

                if (resultado.tipo === 'sesion') {
                    this.showToast('Sesion expirada. Inicie sesion nuevamente.', 'warning');
                    handleUnauthorized();
                    return;
                }
                if (resultado.tipo === 'rechazado') {
                    await dbHelpers.markAsRejected(item.id!, resultado.detalle);
                    rechazados++;
                    continue;
                }
                if (resultado.tipo === 'temporal') {
                    // Se conserva el orden: lo que sigue puede depender de este cambio.
                    await dbHelpers.registrarFallo(item.id!, resultado.detalle);
                    detenido = true;
                    break;
                }

                await this.aplicarMapeos(resultado.mappings);
                await dbHelpers.markAsSynced(item.id!);
            }

            await dbHelpers.clearSyncedItems();

            if (rechazados > 0) {
                this.showToast(`${rechazados} cambio(s) fueron rechazados por el servidor y necesitan revisión`, 'error');
            }
            if (detenido) {
                this.showToast('No se pudo completar la sincronización; se reintentará automáticamente', 'warning');
            }
        } catch (error) {
            console.error('[SyncService] Error en sync up:', error);
            this.showToast('No se pudo completar la sincronización pendiente', 'error');
        } finally {
            this.syncInProgress = false;
            await this.notifyListeners();
        }
    }

    /** Arma lo que se envía al servidor a partir del estado local más reciente. */
    private async prepararEnvio(item: SyncQueueItem): Promise<unknown | null> {
        if (item.entity === 'paciente') {
            const uuid = item.data?.uuidOffline;
            const actual = (uuid && await db.pacientes.get(uuid)) || item.data;
            return actual ? mapPacienteFrontendToBackend(actual) : null;
        }

        if (item.entity === 'consulta') {
            const paciente = (item.data?.uuidPaciente && await db.pacientes.get(item.data.uuidPaciente))
                || (item.data?.cedula && await db.pacientes.where('cedula').equals(item.data.cedula).first())
                || undefined;
            if (!paciente) return null;
            return mapConsultaFrontendToBackend(item.data.consulta, paciente.idPaciente, paciente.uuidOffline);
        }

        return item.data;
    }

    private async enviar(body: { type: string; entity: string; data: unknown }): Promise<ResultadoEnvio> {
        let ultimoError = 'Error de red';

        for (let attempt = 0; attempt <= this.retryDelaysMs.length; attempt++) {
            try {
                const response = await fetch(`${API_BASE_URL}/sync/up`, {
                    method: 'POST',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body)
                });

                if (response.status === 401 || response.status === 403) {
                    return { tipo: 'sesion' };
                }
                if (response.ok) {
                    return { tipo: 'ok', mappings: await response.json().catch(() => []) };
                }

                const detalle = await this.leerError(response);
                if (response.status >= 400 && response.status < 500) {
                    // El servidor entendió la petición y la rechazó: reintentar no cambia nada.
                    return { tipo: 'rechazado', detalle };
                }
                ultimoError = detalle;
            } catch (error) {
                ultimoError = error instanceof Error ? error.message : String(error);
            }

            if (attempt < this.retryDelaysMs.length) {
                await this.wait(this.retryDelaysMs[attempt]);
            }
        }

        return { tipo: 'temporal', detalle: ultimoError };
    }

    private async leerError(response: Response): Promise<string> {
        try {
            const cuerpo = await response.json();
            return cuerpo?.message || `HTTP ${response.status}`;
        } catch {
            return `HTTP ${response.status}`;
        }
    }

    private async aplicarMapeos(mappings: unknown) {
        if (!Array.isArray(mappings)) return;
        for (const m of mappings) {
            if (m?.entityType === 'paciente' && m.uuidOffline && m.newId) {
                await db.pacientes.update(m.uuidOffline, { idPaciente: m.newId });
            }
        }
    }

    async sync(): Promise<void> {
        if (this.syncInProgress) return;
        await this.syncUp();
        await this.syncDown();
    }

    initAutoSync() {
        // Sin sesión no se sincroniza: tras cerrar sesión con cambios pendientes, el servidor
        // respondería 403 y la app mostraría "sesión expirada" en la pantalla de inicio.
        window.addEventListener('online', () => {
            if (getUsuarioActual()) this.syncUp().catch(console.error);
        });
        setInterval(() => {
            if (getUsuarioActual() && navigator.onLine && !this.syncInProgress) this.syncUp().catch(console.error);
        }, 5 * 60 * 1000);
    }
}

export const syncService = new SyncService();
