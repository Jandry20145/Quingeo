import { describe, expect, it } from 'vitest'
import { fechaHoy, fechaISO, horaAhora, horaISO } from './fecha.utils'

describe('horaISO', () => {
  it('acepta horas de 24 horas con o sin segundos', () => {
    expect(horaISO('09:30')).toBe('09:30:00')
    expect(horaISO('9:05')).toBe('09:05:00')
    expect(horaISO('21:44:10')).toBe('21:44:10')
  })

  it('convierte las horas con a. m. / p. m. que generaba el idioma del sistema', () => {
    expect(horaISO('09:44 p.m.')).toBe('21:44:00')
    expect(horaISO('9:44 PM')).toBe('21:44:00')
    expect(horaISO('12:10 a. m.')).toBe('00:10:00')
    expect(horaISO('12:10 p.m.')).toBe('12:10:00')
    expect(horaISO('07:00 am')).toBe('07:00:00')
  })

  it('devuelve undefined para lo que no reconoce', () => {
    expect(horaISO('')).toBeUndefined()
    expect(horaISO('mediodía')).toBeUndefined()
    expect(horaISO('25:00')).toBeUndefined()
  })
})

describe('fechaISO', () => {
  it('convierte d/m/aaaa y respeta aaaa-mm-dd', () => {
    expect(fechaISO('5/3/2026')).toBe('2026-03-05')
    expect(fechaISO('23/11/2026')).toBe('2026-11-23')
    expect(fechaISO('2026-11-23')).toBe('2026-11-23')
    expect(fechaISO('2026-11-23T10:00:00')).toBe('2026-11-23')
  })

  it('devuelve undefined para lo que no reconoce', () => {
    expect(fechaISO('ayer')).toBeUndefined()
  })
})

describe('fecha y hora actuales', () => {
  it('usan un formato fijo, sin depender del idioma del sistema', () => {
    const momento = new Date(2026, 10, 23, 21, 4)
    expect(fechaHoy(momento)).toBe('23/11/2026')
    expect(horaAhora(momento)).toBe('21:04')
  })
})
