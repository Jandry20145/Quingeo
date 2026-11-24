// src/db/db.ts
// IndexedDB Database Schema for HCE Offline-First

import Dexie, { type Table } from 'dexie';
import type { Paciente } from '../models/Paciente';

// Definición de tipos para las tablas adicionales
export interface SyncQueueItem {
    id?: number;
    type: 'CREATE' | 'UPDATE' | 'DELETE';
    entity: 'paciente' | 'consulta' | 'antecedente';
    // Paciente o { cedula, uuidPaciente, consulta }: depende de la entidad
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- forma distinta por entidad
    data: any;
    timestamp: number;
    // 0 = pendiente, 1 = sincronizado, 2 = rechazado por el servidor (requiere revisión).
    // Es numérico porque Dexie no puede indexar booleanos.
    synced: number;
    retries: number;
    lastError?: string;
}

export interface CatalogoItem {
    id?: number;
    tipo: string; // 'provincia', 'canton', 'parroquia', 'enfermedad', etc.
    codigo?: string;
    nombre: string;
    parentId?: number; // Para relaciones jerárquicas
    metadatos?: Record<string, unknown>;
}

export interface AppMetadata {
    key: string;
    value: unknown;
    updatedAt: number;
}

// Clase principal de la base de datos
class HceDatabase extends Dexie {
    // Declaramos las tablas como propiedades con su tipo
    pacientes!: Table<Paciente, string>; // Key: uuidOffline (string)
    syncQueue!: Table<SyncQueueItem, number>;
    catalogos!: Table<CatalogoItem, number>;
    metadata!: Table<AppMetadata, string>;

    constructor() {
        super('HceDatabaseV2');

        // Definir el esquema de la BD (versión 2 - cambio de PK a uuidOffline)
        this.version(2).stores({
            // Tabla de pacientes: indexada por 'uuidOffline' (PK), búsqueda por cedula e idPaciente
            pacientes: 'uuidOffline, cedula, idPaciente, nombres, apellidos, provincia, canton',

            // Cola de sincronización: auto-increment ID, indexada por estado 'synced'
            syncQueue: '++id, synced, timestamp, entity',

            // Catálogos (provincias, cantones, enfermedades, etc.)
            catalogos: '++id, tipo, codigo, nombre, parentId',

            // Metadata de la app (última sincronización, versión de datos, etc.)
            metadata: 'key'
        });
    }
}

// Instancia única de la base de datos (singleton)
export const db = new HceDatabase();

// Helper functions para operaciones comunes
export const dbHelpers = {
    // Obtener todos los pacientes
    async getAllPacientes(): Promise<Paciente[]> {
        return await db.pacientes.toArray();
    },

    // Buscar paciente por cédula
    // Busca por el identificador que usan las rutas: la cédula o, si el paciente no
    // tiene cédula, su UUID local.
    async getPaciente(identificador: string): Promise<Paciente | undefined> {
        if (!identificador) return undefined;
        return (await db.pacientes.where('cedula').equals(identificador).first())
            ?? (await db.pacientes.get(identificador));
    },

    async getPacienteByCedula(cedula: string): Promise<Paciente | undefined> {
        return await db.pacientes.where('cedula').equals(cedula).first();
    },

    // Guardar o actualizar paciente
    async savePaciente(paciente: Paciente): Promise<string> {
        if (!paciente.uuidOffline) {
            paciente.uuidOffline = crypto.randomUUID();
        }
        return await db.pacientes.put(paciente);
    },

    // Eliminar paciente
    async deletePaciente(cedula: string): Promise<void> {
        // Ahora cedula no es PK, buscamos primero
        const paciente = await db.pacientes.where('cedula').equals(cedula).first();
        if (paciente && paciente.uuidOffline) {
            await db.pacientes.delete(paciente.uuidOffline);
        }
    },

    // Agregar item a la cola de sincronización
    async addToSyncQueue(item: Omit<SyncQueueItem, 'id' | 'timestamp' | 'synced' | 'retries'>): Promise<number> {
        return await db.syncQueue.add({
            ...item,
            timestamp: Date.now(),
            synced: 0, // 0 = false
            retries: 0
        });
    },

    // Obtener items pendientes de sincronización
    async getPendingSyncItems(): Promise<SyncQueueItem[]> {
        return await db.syncQueue
            .where('synced')
            .equals(0)
            .sortBy('timestamp');
    },

    // Marcar item como sincronizado
    async markAsSynced(itemId: number): Promise<void> {
        await db.syncQueue.update(itemId, { synced: 1 }); // 1 = true
    },

    // Cambios que el servidor rechazó: no se reintentan solos
    async getRejectedSyncItems(): Promise<SyncQueueItem[]> {
        return await db.syncQueue.where('synced').equals(2).sortBy('timestamp');
    },

    async markAsRejected(itemId: number, motivo: string): Promise<void> {
        await db.syncQueue.update(itemId, { synced: 2, lastError: motivo });
    },

    // Fallo temporal (red o servidor caído): sigue pendiente y se reintenta después
    async registrarFallo(itemId: number, motivo: string): Promise<void> {
        const item = await db.syncQueue.get(itemId);
        if (item) {
            await db.syncQueue.update(itemId, { retries: (item.retries || 0) + 1, lastError: motivo });
        }
    },

    // Cambio aún no aceptado por el servidor (pendiente o rechazado) de una entidad
    // concreta, para fusionar en él las ediciones sucesivas
    async findPendingItem(
        entity: SyncQueueItem['entity'],
        coincide: (data: SyncQueueItem['data']) => boolean
    ): Promise<SyncQueueItem | undefined> {
        const pendientes = await db.syncQueue.where('synced').anyOf(0, 2).toArray();
        return pendientes.find(item => item.entity === entity && coincide(item.data));
    },

    async updateSyncItemData(itemId: number, data: SyncQueueItem['data']): Promise<void> {
        // Si el servidor lo había rechazado, la corrección lo vuelve a poner en cola.
        await db.syncQueue.update(itemId, { data, synced: 0, lastError: undefined });
    },

    // Limpiar items sincronizados (opcional, para no llenar la BD)
    async clearSyncedItems(): Promise<void> {
        await db.syncQueue.where('synced').equals(1).delete();
    },

    // Guardar metadata
    async setMetadata(key: string, value: unknown): Promise<void> {
        await db.metadata.put({ key, value, updatedAt: Date.now() });
    },

    // Obtener metadata
    // El tipo lo indica quien lee (cada clave guarda un valor conocido)
    async getMetadata<T = unknown>(key: string): Promise<T | undefined> {
        const item = await db.metadata.get(key);
        return item?.value as T | undefined;
    }
};
