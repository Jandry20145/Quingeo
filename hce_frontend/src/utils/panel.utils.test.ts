import { describe, expect, it } from 'vitest';
import { cuando, resumenPanel } from './panel.utils';
import { edadTexto } from './fecha.utils';
import { contieneTexto } from './nombres.utils';
import type { Paciente } from '../models/Paciente';

const base = { cedula: '', apellidos: 'X', fechaNacimiento: '2020-01-01', sexo: '' };

describe('panel', () => {
  it('solo cuenta el control de la última consulta', () => {
    const p: Paciente = { ...base, nombres: 'A', historiaClinica: [
      { id: '1', fecha: '1/3/2026', hora: '9:00', diagnostico: { proximaCita: '2026-03-10' } },
      { id: '2', fecha: '10/3/2026', hora: '9:00', diagnostico: { proximaCita: '' } },
    ] };
    const r = resumenPanel([p], new Date(2026, 2, 10));
    expect(r.controles).toHaveLength(0);
    expect(r.consultasHoy).toBe(1);
    expect(r.recientes.map(f => f.consulta.id)).toEqual(['2', '1']);
  });
  it('dice cuándo toca', () => {
    expect(cuando('2026-03-10', '2026-03-10')).toBe('Hoy');
    expect(cuando('2026-03-08', '2026-03-10')).toBe('Hace 2 días');
    expect(cuando('2026-03-13', '2026-03-10')).toBe('En 3 días');
  });
});

describe('textos', () => {
  it('calcula la edad con singular y plural', () => {
    const hoy = new Date(2026, 11, 22);
    expect(edadTexto('2026-01-22', hoy)).toBe('11 meses');
    expect(edadTexto('2025-11-23', hoy)).toBe('1 año');
    expect(edadTexto('2022-10-22', hoy)).toBe('4 años, 2 meses');
    expect(edadTexto('2027-01-01', hoy)).toBe('');
  });
  it('busca sin tildes', () => expect(contieneTexto('Samuel Guamán', 'guaman')).toBe(true));
});
