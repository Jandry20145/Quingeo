import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { calcularApgar, calcularEdadMeses, calcularIMC, edadMesesOMS, errorEnVitales, interpretarGlasgow, obtenerZScore, validarFechaNoFutura } from './medicaCalcular'

describe('calcularIMC', () => {
  it('en niños depende de la edad y el sexo, no de los cortes de adulto', () => {
    // IMC 16: normal a los 5 años; un adulto tendría bajo peso.
    expect(calcularIMC(19.36, 110, 60, 'Masculino')).toMatchObject({ valor: '16.00', interpretacion: 'Normal' })
    // IMC 22: obesidad a los 10 años; un adulto sería normal.
    expect(calcularIMC(43.12, 140, 120, 'Masculino').interpretacion).toBe('Obesidad')
  })

  it('usa los cortes de adulto desde los 19 años', () => {
    expect(calcularIMC(70, 175, 240, 'Femenino')).toMatchObject({ valor: '22.86', interpretacion: 'Normal' })
    expect(calcularIMC(50, 175, 240).interpretacion).toBe('Bajo peso')
    expect(calcularIMC(100, 175, 240).interpretacion).toBe('Obesidad')
  })

  it('devuelve vacío si falta el peso o la talla', () => {
    expect(calcularIMC(0, 175, 60, 'Masculino').valor).toBe('')
    expect(calcularIMC(NaN, 110, 60, 'Masculino').valor).toBe('')
  })
})

describe('calcularApgar', () => {
  it('suma los cinco componentes', () => {
    expect(calcularApgar({ apariencia: 2, pulso: 2, reflejos: 1, tonoMuscular: 2, respiracion: 2 })).toBe(9)
  })
})

describe('obtenerZScore', () => {
  const z = (...args: Parameters<typeof obtenerZScore>) => parseFloat(obtenerZScore(...args).valor)

  // Valores de las tablas simplificadas que publica la OMS (redondeados a una décima).
  it.each([
    ['Peso/Edad', 18.3, 60, 'Masculino', 0], ['Peso/Edad', 14.1, 60, 'Masculino', -2], ['Peso/Edad', 24.2, 60, 'Masculino', 2],
    ['Peso/Edad', 7.0, 12, 'Femenino', -2], ['Peso/Edad', 11.5, 12, 'Femenino', 2],
    ['Talla/Edad', 75.7, 12, 'Masculino', 0], ['Talla/Edad', 71.0, 12, 'Masculino', -2], ['Talla/Edad', 99.9, 60, 'Femenino', -2],
    ['Talla/Edad', 176.5, 228, 'Masculino', 0],
    ['IMC/Edad', 16.4, 120, 'Masculino', 0], ['IMC/Edad', 21.4, 120, 'Masculino', 2], ['IMC/Edad', 25.0, 228, 'Femenino', 1],
  ] as const)('%s de %f a los %i meses (%s) equivale a %i DE', (tipo, valor, meses, sexo, esperado) => {
    expect(Math.abs(z(tipo, valor, meses, sexo) - esperado)).toBeLessThan(0.05)
  })

  it('clasifica según la edad', () => {
    expect(obtenerZScore('Talla/Edad', 78, 24, 'Femenino').interpretacion).toBe('Baja talla')
    expect(obtenerZScore('IMC/Edad', 18.5, 48, 'Masculino').interpretacion).toBe('Sobrepeso')
    expect(obtenerZScore('IMC/Edad', 20, 120, 'Masculino').interpretacion).toBe('Sobrepeso')
    expect(obtenerZScore('IMC/Edad', 12, 48, 'Masculino').interpretacion).toBe('Emaciación severa')
  })

  it('no mezcla medidas acostado y de pie justo antes de los 2 años', () => {
    // La mediana acostado a los 24 meses es 87,8 cm; de pie, 87,1 cm.
    expect(Math.abs(z('Talla/Edad', 87.8, 23.99, 'Masculino'))).toBeLessThan(0.05)
    expect(Math.abs(z('Talla/Edad', 87.1, 24, 'Masculino'))).toBeLessThan(0.05)
  })

  it('avisa si la medida es improbable, si falta el sexo o si no hay referencia', () => {
    expect(obtenerZScore('Talla/Edad', 11, 60, 'Masculino').interpretacion).toMatch(/improbable/)
    expect(obtenerZScore('Peso/Edad', 18, 60, '')).toMatchObject({ valor: '', interpretacion: 'Falta el sexo del paciente' })
    expect(obtenerZScore('Peso/Edad', 40, 130, 'Femenino')).toMatchObject({ valor: '', interpretacion: 'Sin referencia desde los 10 años' })
    expect(obtenerZScore('IMC/Edad', 22, 240, 'Femenino').interpretacion).toBe('Sin referencia desde los 19 años')
    expect(obtenerZScore('IMC/Edad', 0, 60, 'Femenino').interpretacion).toBe('')
  })
})

describe('interpretarGlasgow', () => {
  it('baja de normal a grave', () => {
    expect([15, 14, 13, 12, 9, 8, 3].map(interpretarGlasgow)).toEqual([
      'Normal', 'Alteración leve', 'Alteración leve', 'Alteración moderada', 'Alteración moderada', 'Alteración grave', 'Alteración grave',
    ])
    expect([0, 2, 16, NaN].map(interpretarGlasgow)).toEqual(['', '', '', ''])
  })
})

describe('errorEnVitales', () => {
  it('acepta vacíos y valores posibles, y señala el primero imposible', () => {
    expect(errorEnVitales({ peso: '', talla: '110', spo2: '97' })).toBeNull()
    expect(errorEnVitales({ peso: '18', temperatura: '385' })?.id).toBe('temperatura')
    expect(errorEnVitales({ spo2: '970' })?.id).toBe('spo2')
  })
})

describe('edadMesesOMS', () => {
  it('usa la fecha de la medición, en cualquiera de los dos formatos', () => {
    expect(edadMesesOMS('2022-01-01', '1/1/2027')).toBeCloseTo(60, 0)
    expect(edadMesesOMS('2022-01-01', '2024-01-01')).toBeCloseTo(24, 0)
    expect(edadMesesOMS('', '2024-01-01')).toBeNull()
    expect(edadMesesOMS('2025-01-01', '2024-01-01')).toBeNull()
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
