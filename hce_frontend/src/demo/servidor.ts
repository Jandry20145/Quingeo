// Servidor simulado de la demostración: responde a las mismas rutas que el backend real, sin
// salir del navegador. Lo que se escribe queda en IndexedDB y se borra al cerrar sesión.
import { db, type CatalogoItem } from '../db/db';
import { fechaISO, horaISO } from '../utils/fecha.utils';
import { consultasDemo, pacientesDemo, USUARIOS_DEMO } from './datos';

let usuarios = [...USUARIOS_DEMO];

const json = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { 'Content-Type': 'application/json' } });

async function catalogos(): Promise<CatalogoItem[]> {
  const { default: datos } = await import('./catalogos.json');
  const lista = (tipo: string, valores: string[]) => valores.map(nombre => ({ tipo, codigo: nombre, nombre }));
  return [
    ...(['provincia', 'canton', 'parroquia', 'enfermedad'] as const).flatMap(tipo =>
      (datos[tipo] as Array<Array<string | number>>).map(([codigo, nombre, parentId]) =>
        ({ tipo, codigo: String(codigo), nombre: String(nombre), parentId: parentId as number | undefined }))),
    ...lista('sexo', ['Masculino', 'Femenino']),
    ...lista('tipoSangre', ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-']),
    ...lista('parentesco', ['Madre', 'Padre', 'Abuelo/a', 'Tío/a', 'Hermano/a', 'Otro/Tutor']),
    ...lista('nivelEducativo', ['Ninguno', 'Primaria', 'Secundaria', 'Superior / Universitario', 'Postgrado']),
  ];
}

async function historial() {
  const pacientes = await db.pacientes.toArray();
  return pacientes
    .flatMap(p => (p.historiaClinica ?? []).map(c => ({
      usuarioNombre: c.usuario || 'medico',
      accion: 'CONSULTA REGISTRADA',
      pacienteNombre: `${p.nombres} ${p.apellidos}`,
      fechaHora: `${fechaISO(c.fecha)}T${horaISO(c.hora) ?? '00:00:00'}`,
    })))
    .sort((a, b) => b.fechaHora.localeCompare(a.fechaHora))
    .map((fila, i) => ({ id: i + 1, ...fila }));
}

const sinTildes = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export async function responder(metodo: string, ruta: string, parametros: URLSearchParams, cuerpo: Record<string, unknown>): Promise<Response> {
  const clave = `${metodo} ${ruta}`;
  if (clave === 'POST /auth/login') {
    const usuario = usuarios.find(u => u.username === cuerpo.username);
    if (!usuario) return json({ error: 'Usuario o contraseña incorrectos' }, 401);
    const { username, nombres, apellidos, cargo } = usuario;
    return json({ username, nombres, apellidos, cargo });
  }
  if (clave === 'POST /auth/logout') return json({ success: true });
  if (clave === 'POST /auth/password') return json({ message: 'En la demostración no hay contraseñas que cambiar.' }, 400);
  if (clave === 'GET /auth/historial') return json(await historial());

  if (clave === 'GET /sync/down') {
    const serverTime = new Date().toISOString();
    return json(parametros.has('since')
      ? { pacientes: [], consultas: [], catalogos: [], serverTime }
      : { pacientes: pacientesDemo(), consultas: consultasDemo(), catalogos: await catalogos(), serverTime });
  }
  if (clave === 'POST /sync/up') {
    const datos = cuerpo.data as { uuidOffline?: string; idPaciente?: number } | undefined;
    if (cuerpo.entity !== 'paciente') return json([]);
    const ultimo = await db.pacientes.orderBy('idPaciente').last();
    return json([{ entityType: 'paciente', uuidOffline: datos?.uuidOffline, newId: datos?.idPaciente ?? (ultimo?.idPaciente ?? 0) + 1 }]);
  }
  if (clave === 'GET /catalogos/cie10/buscar') {
    const texto = sinTildes(parametros.get('q') ?? '');
    const enfermedades = await db.catalogos.where('tipo').equals('enfermedad').toArray();
    return json(enfermedades
      .filter(e => sinTildes(`${e.codigo} ${e.nombre}`).includes(texto))
      .slice(0, 20)
      .map(({ codigo, nombre }) => ({ codigo, nombre })));
  }

  if (clave === 'GET /admin/usuarios') return json(usuarios);
  if (clave === 'POST /admin/usuarios') {
    if (usuarios.some(u => u.username === cuerpo.username)) return json({ message: 'Ese nombre de usuario ya existe' }, 400);
    const { username, nombres, apellidos, cargo } = cuerpo as Record<string, string>;
    usuarios = [...usuarios, { idPersonal: Math.max(...usuarios.map(u => u.idPersonal)) + 1, username, nombres, apellidos, cargo }];
    return json(usuarios.at(-1));
  }
  if (metodo === 'PUT' && /^\/admin\/usuarios\/[^/]+\/password$/.test(ruta)) return json({ success: true });
  return json({ message: 'Esta función no está disponible en la demostración.' }, 404);
}

/** Sustituye `fetch` solo para las rutas de la API; el resto de peticiones no cambia. */
export function instalarServidorDemo(base: string) {
  const original = window.fetch.bind(window);
  const prefijo = new URL(base, window.location.origin).href;
  window.fetch = async (entrada, opciones) => {
    const url = new URL(entrada instanceof Request ? entrada.url : entrada, window.location.origin);
    if (!url.href.startsWith(`${prefijo}/`)) return original(entrada, opciones);
    const cuerpo = typeof opciones?.body === 'string' ? JSON.parse(opciones.body) : {};
    return responder(opciones?.method ?? 'GET', url.pathname.slice(new URL(prefijo).pathname.length), url.searchParams, cuerpo);
  };
}
