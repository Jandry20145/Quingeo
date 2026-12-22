// Genera src/demo/catalogos.json a partir de los catálogos de la migración inicial, con las
// mismas reglas de SyncService.java (cantones y parroquias sin repetidos).
// Uso: node scripts/generar-catalogos-demo.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const raiz = new URL('../../', import.meta.url);
const sql = readFileSync(new URL('backend-hce/src/main/resources/db/migration/V1__esquema_base.sql', raiz), 'utf8');

function filas(tabla) {
  return sql.split('\n').filter(l => l.startsWith(`INSERT INTO \`${tabla}\``)).flatMap(linea => {
    const salida = [];
    for (const [tupla] of linea.matchAll(/\((\d+),(?:[^()']|'(?:[^'\\]|\\.|'')*')*\)/g)) {
      salida.push([...tupla.slice(1, -1).matchAll(/'((?:[^'\\]|\\.|'')*)'|([^,]+)/g)]
        .map(m => m[1] !== undefined ? m[1].replace(/\\(.)/g, '$1').replace(/''/g, "'") : m[2] === 'NULL' ? null : Number(m[2])));
    }
    return salida;
  });
}
const normal = t => t.normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().toLowerCase();

const parroquias = filas('parroquias').map(([id, nombre, canton]) => ({ id, nombre, canton }));
const cantones = filas('cantones').map(([id, , nombre, provincia]) => ({ id, nombre, provincia, n: parroquias.filter(p => p.canton === id).length }));
const canonico = new Map();
for (const c of cantones) {
  const k = `${c.provincia}:${normal(c.nombre)}`, a = canonico.get(k);
  if (!a || c.n > a.n || (c.n === a.n && c.id < a.id)) canonico.set(k, c);
}
const destino = new Map(cantones.map(c => [c.id, canonico.get(`${c.provincia}:${normal(c.nombre)}`).id]));
const unicas = new Map();
for (const p of parroquias) {
  const padre = destino.get(p.canton) ?? p.canton, k = `${padre}:${normal(p.nombre)}`, a = unicas.get(k);
  if (!a || p.id < a.id) unicas.set(k, { ...p, canton: padre });
}
const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es');
const datos = {
  provincia: filas('provincias').map(([id, nombre]) => [String(id), nombre]),
  canton: [...canonico.values()].sort(porNombre).map(c => [String(c.id), c.nombre, c.provincia]),
  parroquia: [...unicas.values()].sort(porNombre).map(p => [String(p.id), p.nombre, p.canton]),
  enfermedad: filas('enfermedades').map(([, codigo, nombre]) => [codigo, nombre]),
};
writeFileSync(new URL('../src/demo/catalogos.json', import.meta.url), JSON.stringify(datos));
console.log(Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, v.length])));
