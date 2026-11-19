import { describe, expect, it } from 'vitest'
import { partirNombre } from './nombres.utils'

describe('partirNombre', () => {
  it('separa dos palabras simples', () => {
    expect(partirNombre('Ana María')).toEqual({ primero: 'Ana', segundo: 'María' })
    expect(partirNombre('Prueba Uno')).toEqual({ primero: 'Prueba', segundo: 'Uno' })
  })

  it('mantiene las partículas junto al apellido que acompañan', () => {
    expect(partirNombre('De la Cruz Pérez')).toEqual({ primero: 'De la Cruz', segundo: 'Pérez' })
    expect(partirNombre('Del Pozo')).toEqual({ primero: 'Del Pozo', segundo: '' })
  })

  it('deja en el segundo elemento todo lo que sigue al primero', () => {
    expect(partirNombre('María del Carmen')).toEqual({ primero: 'María', segundo: 'del Carmen' })
    expect(partirNombre('Pérez de la Torre')).toEqual({ primero: 'Pérez', segundo: 'de la Torre' })
  })

  it('acepta una sola palabra, espacios de más y valores vacíos', () => {
    expect(partirNombre('  Ana  ')).toEqual({ primero: 'Ana', segundo: '' })
    expect(partirNombre('')).toEqual({ primero: '', segundo: '' })
    expect(partirNombre(undefined)).toEqual({ primero: '', segundo: '' })
  })
})
