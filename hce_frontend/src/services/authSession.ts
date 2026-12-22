import { db, dbHelpers } from '../db/db';

export const API_BASE_URL = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '/api';

const CLAVE_SESION = 'usuarioLogueado';

export interface UsuarioSesion {
    username?: string;
    nombres?: string;
    apellidos?: string;
    cargo?: string;
}

/** Perfil guardado al iniciar sesión. El token va aparte, en una cookie HttpOnly. */
export function getUsuarioActual(): UsuarioSesion | null {
    try {
        const guardado = localStorage.getItem(CLAVE_SESION);
        return guardado ? JSON.parse(guardado) as UsuarioSesion : null;
    } catch {
        return null;
    }
}

export function esAdmin(): boolean {
    return getUsuarioActual()?.cargo === 'admin';
}

export function nombreVisible(usuario: UsuarioSesion | null): string {
    if (!usuario) return 'Invitado';
    const completo = [usuario.nombres, usuario.apellidos].filter(Boolean).join(' ').trim();
    return completo || usuario.username || 'Usuario';
}

export function clearStoredSession() {
    localStorage.removeItem(CLAVE_SESION);
}

/** Comprueba las credenciales y guarda el perfil; el JWT queda en una cookie HttpOnly. */
export async function iniciarSesion(username: string, password: string): Promise<UsuarioSesion> {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    }).catch(() => { throw new Error('No hay conexión con el servidor. Revise la red e inténtelo de nuevo.'); });

    const datos = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(datos.error || datos.message || 'Usuario o contraseña incorrectos');
    localStorage.setItem(CLAVE_SESION, JSON.stringify(datos));
    return datos;
}

export function handleUnauthorized(message = 'Su sesión expiró. Inicie sesión nuevamente.') {
    clearStoredSession();
    window.alert(message);
    window.location.replace('/');
}

/**
 * Borra de este equipo los datos de pacientes descargados. Solo debe llamarse cuando no
 * quedan cambios por subir: lo que no llegó al servidor se perdería.
 */
export async function borrarDatosLocales(): Promise<void> {
    await db.transaction('rw', db.pacientes, db.syncQueue, db.metadata, async () => {
        await db.pacientes.clear();
        await db.syncQueue.clear();
        await db.metadata.clear();
    });
}

export interface ResultadoCierre {
    /** Cambios que no se pudieron subir y siguen guardados en este equipo. */
    cambiosConservados: number;
}

/**
 * Cierra la sesión. Si todo está sincronizado, borra los datos de pacientes del equipo
 * (puede ser un equipo compartido). Si quedan cambios sin subir, los conserva para no
 * perderlos: se enviarán en el próximo inicio de sesión.
 */
export async function cerrarSesion(sincronizar: () => Promise<void>): Promise<ResultadoCierre> {
    try {
        await sincronizar();
    } catch (error) {
        console.warn('[authSession] No se pudo sincronizar antes de cerrar sesión:', error);
    }

    const pendientes = (await dbHelpers.getPendingSyncItems()).length
        + (await dbHelpers.getRejectedSyncItems()).length;

    if (pendientes === 0) {
        await borrarDatosLocales();
    }

    try {
        await fetch(`${API_BASE_URL}/auth/logout`, { method: 'POST', credentials: 'include' });
    } catch (error) {
        console.warn('[authSession] No se pudo avisar al servidor del cierre de sesión:', error);
    }

    clearStoredSession();
    return { cambiosConservados: pendientes };
}
