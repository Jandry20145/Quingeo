import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { calcularApgar, calcularEdadMeses, calcularIMC, obtenerZScore, validarFechaNoFutura } from './medicaCalcular'

describe('calcularIMC', () => {
  it('calcula el índice y lo clasifica', () => {
    expect(calcularIMC(70, 175)).toMatchObject({ valor: '22.86', categoria: 'Eutrófico' })
    expect(calcularIMC(50, 175).categoria).toBe('Bajo Peso')
    expect(calcularIMC(85, 175).categoria).toBe('Sobrepeso')
    expect(calcularIMC(100, 175).categoria).toBe('Obesidad')
  })

  it('devuelve vacío si falta el peso o la talla', () => {
    expect(calcularIMC(0, 175).valor).toBe('')
    expect(calcularIMC(70, 0).valor).toBe('')
  })
})

describe('calcularApgar', () => {
  it('suma los cinco componentes', () => {
    expect(calcularApgar({ apariencia: 2, pulso: 2, reflejos: 1, tonoMuscular: 2, respiracion: 2 })).toBe(9)
  })
})

describe('obtenerZScore', () => {
  it('marca como normal un valor igual a la media de referencia', () => {
    expect(obtenerZScore('IMC/Edad', 16, 48)).toMatchObject({ valor: '0.00 SD', interpretacion: 'Normal' })
  })

  it('señala desviaciones de más de dos desviaciones estándar', () => {
    expect(obtenerZScore('IMC/Edad', 20, 48).interpretacion).toBe('Desviación Superior')
    expect(obtenerZScore('IMC/Edad', 12, 48).interpretacion).toBe('Desviación Inferior')
  })

  it('no aplica a mayores de 19 años', () => {
    expect(obtenerZScore('IMC/Edad', 22, 240).interpretacion).toBe('Paciente Adulto')
  })
})

describe('funciones con fecha', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 5, 15, 12))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('calcularEdadMeses cuenta meses calendario y nunca es negativo', () => {
    expect(calcularEdadMeses('2024-06-15T12:00:00')).toBe(24)
    expect(calcularEdadMeses('2027-01-15T12:00:00')).toBe(0)
    expect(calcularEdadMeses('')).toBe(0)
  })

  it('validarFechaNoFutura acepta hoy y el pasado, y rechaza el futuro', () => {
    expect(validarFechaNoFutura('2026-06-15')).toBe(true)
    expect(validarFechaNoFutura('2020-01-01')).toBe(true)
    expect(validarFechaNoFutura('2026-12-31')).toBe(false)
  })
})
