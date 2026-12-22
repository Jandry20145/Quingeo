import { describe, expect, it } from 'vitest'
import { validarCedulaEcuatoriana } from './cedula.utils'

describe('validarCedulaEcuatoriana', () => {
  it('acepta una cédula con dígito verificador correcto', () => {
    expect(validarCedulaEcuatoriana('1710034065')).toBe(true)
  })

  it('rechaza un dígito verificador incorrecto', () => {
    expect(validarCedulaEcuatoriana('1710034066')).toBe(false)
  })

  it('rechaza longitudes distintas de 10 y caracteres no numéricos', () => {
    expect(validarCedulaEcuatoriana('171003406')).toBe(false)
    expect(validarCedulaEcuatoriana('17100340655')).toBe(false)
    expect(validarCedulaEcuatoriana('17100A4065')).toBe(false)
    expect(validarCedulaEcuatoriana('')).toBe(false)
  })

  it('rechaza códigos de provincia fuera de 01-24', () => {
    expect(validarCedulaEcuatoriana('0010034065')).toBe(false)
    expect(validarCedulaEcuatoriana('2510034065')).toBe(false)
  })

  it('rechaza un tercer dígito de 6 o más (no es persona natural)', () => {
    expect(validarCedulaEcuatoriana('1760034065')).toBe(false)
  })
})
