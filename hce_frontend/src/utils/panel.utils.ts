import type { Consulta } from '../models/Consulta';
import type { Paciente } from '../models/Paciente';
import { fechaHoy, fechaISO, horaISO } from './fecha.utils';

export interface FilaPanel { paciente: Paciente; consulta: Consulta; fecha: string }

const ultimaConsulta = (p: Paciente) => p.historiaClinica?.at(-1);

/** Alergias de la última consulta o, si no tiene, las anotadas en la ficha. */
export function alergiasDe(p: Paciente) {
  const alergias = ultimaConsulta(p)?.antecedentes?.personales?.alergias ?? p.antecedentes?.personales?.alergias;
  return alergias?.tiene ? alergias : undefined;
}

/** Cifras y listas del panel, a partir de los pacientes guardados en este equipo. */
export function resumenPanel(pacientes: Paciente[], ahora = new Date()) {
  const hoy = fechaISO(fechaHoy(ahora))!;
  const consultas = pacientes.flatMap(paciente => (paciente.historiaClinica ?? [])
    .map(consulta => ({ paciente, consulta, fecha: fechaISO(consulta.fecha) ?? '' })));

  // Solo cuenta el control pedido en la última consulta: una visita posterior lo da por atendido.
  const controles = pacientes.flatMap((paciente): FilaPanel[] => {
    const consulta = ultimaConsulta(paciente);
    const fecha = fechaISO(consulta?.diagnostico?.proximaCita);
    return consulta && fecha ? [{ paciente, consulta, fecha }] : [];
  }).sort((a, b) => a.fecha.localeCompare(b.fecha));

  const momento = (f: FilaPanel) => `${f.fecha} ${horaISO(f.consulta.hora) ?? ''}`;
  return {
    hoy,
    totalPacientes: pacientes.length,
    consultasHoy: consultas.filter(f => f.fecha === hoy).length,
    conAlergias: pacientes.filter(alergiasDe).length,
    controles,
    recientes: [...consultas].sort((a, b) => momento(b).localeCompare(momento(a))),
  };
}

/** "Hoy", "Mañana", "Hace 2 días" o la fecha corta si queda lejos. */
export function cuando(fecha: string, hoy: string): string {
  const dias = Math.round((Date.parse(fecha) - Date.parse(hoy)) / 86_400_000);
  if (dias === 0) return 'Hoy';
  if (dias === 1) return 'Mañana';
  if (dias === -1) return 'Ayer';
  if (dias > 1 && dias <= 7) return `En ${dias} días`;
  if (dias < -1 && dias >= -7) return `Hace ${-dias} días`;
  const mismoAnio = fecha.slice(0, 4) === hoy.slice(0, 4);
  return new Date(`${fecha}T12:00`).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: mismoAnio ? undefined : 'numeric' });
}
