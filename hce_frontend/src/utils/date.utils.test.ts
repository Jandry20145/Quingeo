import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { calcularEdad } from './date.utils'

describe('calcularEdad', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 5, 15, 12))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('devuelve años y meses cumplidos', () => {
    expect(calcularEdad('2022-03-15T12:00:00')).toEqual({ años: 4, meses: 3 })
  })

  it('resta un año cuando aún no llega el mes de cumpleaños', () => {
    expect(calcularEdad('2022-09-15T12:00:00')).toEqual({ años: 3, meses: 9 })
  })

  it('devuelve null para una fecha de nacimiento futura', () => {
    expect(calcularEdad('2027-01-01T12:00:00')).toBeNull()
  })
})
