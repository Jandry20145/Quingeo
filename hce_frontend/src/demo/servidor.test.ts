import 'fake-indexeddb/auto';
import { beforeAll, describe, expect, it, vi } from 'vitest';

const almacen = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => almacen.get(k) ?? null, setItem: (k: string, v: string) => almacen.set(k, v), removeItem: (k: string) => almacen.delete(k) });
vi.stubGlobal('navigator', { onLine: true });
const fuera = vi.fn(async () => new Response('externo'));
vi.stubGlobal('window', { fetch: fuera, location: { origin: 'http://localhost' }, addEventListener: () => undefined });

const { instalarServidorDemo } = await import('./servidor');
const { db } = await import('../db/db');
const { iniciarSesion } = await import('../services/authSession');
const { syncService } = await import('../services/syncService');
const { agregarConsulta, registrarPaciente } = await import('../services/dbPacienteService');
const { resumenPanel } = await import('../utils/panel.utils');

describe('servidor de la demostración', () => {
  beforeAll(async () => {
    instalarServidorDemo('/api');
    vi.stubGlobal('fetch', window.fetch);
    await iniciarSesion('medico', '');
    await syncService.syncDown();
  });

  it('entra con un clic y descarga pacientes, consultas y catálogos', async () => {
    expect(almacen.get('usuarioLogueado')).toContain('"cargo":"medico"');
    const resumen = resumenPanel(await db.pacientes.toArray());
    expect(resumen).toMatchObject({ totalPacientes: 6, consultasHoy: 2, conAlergias: 2 });
    expect(resumen.controles).toHaveLength(5);
    // El registro vuelve a descargar todo si faltan catálogos
    expect(await db.catalogos.where('tipo').equals('parroquia').count()).toBeGreaterThan(1000);
    expect(await db.catalogos.where('tipo').equals('canton').count()).toBeGreaterThan(200);
  });

  it('los pacientes ficticios no usan números con formato de cédula', async () => {
    for (const p of await db.pacientes.toArray()) expect(p.cedula).toMatch(/^DEMO-/);
  });

  it('registra un paciente, le agrega una consulta y la sube', async () => {
    const nuevo = await registrarPaciente({ cedula: 'PRUEBA-1', nombres: 'Ana', apellidos: 'Prueba', fechaNacimiento: '2024-01-01', sexo: 'Femenino' });
    expect(nuevo.idPaciente).toBe(7);
    expect(await agregarConsulta('PRUEBA-1', { id: 'c1', fecha: '1/2/2026', hora: '10:00' })).toBe(true);
    await syncService.syncUp();
    expect(await syncService.getStatus()).toMatchObject({ pendingChanges: 0, failedChanges: 0 });
  });

  it('busca diagnósticos sin importar las tildes', async () => {
    const r = await (await fetch('/api/catalogos/cie10/buscar?q=neumonia')).json();
    expect(r).toContainEqual({ codigo: 'J18', nombre: 'Neumonía' });
  });

  it('rechaza usuarios desconocidos y deja pasar lo que no es de la API', async () => {
    await expect(iniciarSesion('nadie', '')).rejects.toThrow('incorrectos');
    expect(await (await fetch('/logo.svg')).text()).toBe('externo');
  });
});
