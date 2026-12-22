// Fecha y hora de las consultas, con un formato fijo.
//
// Antes se usaba el formato del idioma del sistema, así que la misma consulta podía guardarse
// como "23/11/2026 09:44 p.m." en un equipo y "11/23/2026 9:44 PM" en otro, y el servidor
// rechazaba esas horas. Ahora se guardan siempre como d/m/aaaa y HH:mm (24 horas).

const dosCifras = (n: number) => String(n).padStart(2, '0');

/** Fecha de hoy como d/m/aaaa (el formato que muestran las pantallas). */
export function fechaHoy(ahora = new Date()): string {
  return `${ahora.getDate()}/${ahora.getMonth() + 1}/${ahora.getFullYear()}`;
}

/** Hora actual como HH:mm en 24 horas. */
export function horaAhora(ahora = new Date()): string {
  return `${dosCifras(ahora.getHours())}:${dosCifras(ahora.getMinutes())}`;
}

/** Edad a partir de la fecha de nacimiento: "11 meses", "4 años, 2 meses", "8 años". */
export function edadTexto(fechaNacimiento?: string, ahora = new Date()): string {
  const iso = fechaISO(fechaNacimiento);
  if (!iso) return '';
  const [anio, mes, dia] = iso.split('-').map(Number);
  const total = (ahora.getFullYear() - anio) * 12 + (ahora.getMonth() + 1 - mes) - (ahora.getDate() < dia ? 1 : 0);
  if (total < 0) return '';
  const anios = Math.floor(total / 12), meses = total % 12;
  const contar = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
  return [anios && contar(anios, 'año', 'años'), (meses || !anios) && contar(meses, 'mes', 'meses')].filter(Boolean).join(', ');
}

/**
 * Convierte una hora guardada en cualquiera de los formatos que la app usó a HH:mm:ss.
 * Acepta "9:44", "09:44:00", "09:44 p.m.", "9:44 PM" o "09:44 a. m.".
 * Devuelve undefined si no la reconoce.
 */
export function horaISO(hora?: string): string | undefined {
  if (!hora) return undefined;
  const m = hora.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(?:([ap])\.?\s*m\.?)?$/i);
  if (!m) return undefined;
  let horas = Number(m[1]);
  const minutos = Number(m[2]);
  const segundos = Number(m[3] ?? 0);
  const meridiano = m[4]?.toLowerCase();
  if (meridiano === 'p' && horas < 12) horas += 12;
  if (meridiano === 'a' && horas === 12) horas = 0;
  if (horas > 23 || minutos > 59 || segundos > 59) return undefined;
  return `${dosCifras(horas)}:${dosCifras(minutos)}:${dosCifras(segundos)}`;
}

/**
 * Convierte una fecha guardada como d/m/aaaa o aaaa-mm-dd a aaaa-mm-dd.
 * Devuelve undefined si no la reconoce.
 */
export function fechaISO(fecha?: string): string | undefined {
  if (!fecha) return undefined;
  const iso = fecha.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const dmy = fecha.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmy) return `${dmy[3]}-${dosCifras(Number(dmy[2]))}-${dosCifras(Number(dmy[1]))}`;
  return undefined;
}
