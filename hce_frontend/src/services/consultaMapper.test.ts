import { describe, expect, it } from 'vitest'
import { mapConsultaBackendToFrontend, mapConsultaFrontendToBackend, type ConsultaBackend } from './consultaMapper'

const consultaLocal = {
  id: 'consulta-local-1',
  fecha: '5/3/2026',
  hora: '09:30',
  motivo: 'Fiebre',
  enfermedadActual: 'Tres días de evolución',
  usuario: 'medico.prueba',
  signosVitales: { peso: '15.2', talla: '98', temperatura: '38.5', fc: '110', fr: '24', spo2: '97' },
  diagnostico: {
    principal: { cie10: 'J00', descripcion: 'Rinofaringitis aguda', tipo: 'Definitivo' as const },
    resultados: [{ examen: 'Hemograma', tipo: 'Laboratorio', resultado: 'Normal' }],
    plan: {
      farmacologico: { esquema: 'Paracetamol', viaOral: '5 ml cada 8 h' },
      noFarmacologico: { hidratacion: true },
    },
    cierre: { referenciaHospital: true, motivoReferencia: 'Valoración' },
  },
}

describe('mapConsultaFrontendToBackend', () => {
  const enviado = mapConsultaFrontendToBackend(consultaLocal, 42)

  it('convierte fecha d/m/aaaa y hora hh:mm al formato ISO', () => {
    expect(enviado.fecha).toBe('2026-03-05')
    expect(enviado.hora).toBe('09:30:00')
  })

  it('convierte los signos vitales de texto a número', () => {
    expect(enviado).toMatchObject({ idPaciente: 42, peso: 15.2, talla: 98, temperatura: 38.5, fc: 110, fr: 24, spo2: 97 })
    expect(enviado.perimetroCefalico).toBeNull()
  })

  it('toma los signos vitales del examen físico, donde los guarda el formulario, y no inventa ceros', () => {
    const { signosVitales: vitales, ...sinSignos } = consultaLocal
    const delFormulario = mapConsultaFrontendToBackend({ ...sinSignos, examenFisico: { vitales: { ...vitales, fc: '' } } }, 42)
    expect(delFormulario).toMatchObject({ peso: 15.2, talla: 98, temperatura: 38.5, fc: null, fr: 24, spo2: 97 })
  })

  it('arma el diagnóstico, el plan y los estudios', () => {
    expect(enviado.diagnosticoTexto).toBe('J00 - Rinofaringitis aguda')
    expect(enviado.tipoDiagnostico).toBe('DEFINITIVO')
    expect(enviado.listaPlan).toEqual([
      expect.objectContaining({ medicamento: 'Paracetamol', indicaciones: 'Via oral: 5 ml cada 8 h | Hidratacion' }),
    ])
    expect(enviado.listaEstudios).toEqual([
      { tipo: 'Laboratorio', descripcion: 'Hemograma', fecha: '2026-03-05', resultado: 'Normal' },
    ])
  })

  it('envía la referencia y conserva la consulta original como respaldo', () => {
    expect(enviado.referenciaHospital).toBe(true)
    expect(enviado.motivoReferencia).toBe('Valoración')
    expect(enviado.jsonCompleto).toBe(consultaLocal)
  })

  it('vacía el motivo de referencia cuando no hay referencia', () => {
    const sinReferencia = mapConsultaFrontendToBackend(
      { ...consultaLocal, diagnostico: { ...consultaLocal.diagnostico, cierre: { referenciaHospital: false, motivoReferencia: 'x' } } },
      42,
    )
    expect(sinReferencia.motivoReferencia).toBe('')
  })

  it('usa textos por defecto cuando faltan datos', () => {
    const minimo = mapConsultaFrontendToBackend({ usuario: 'medico.prueba' }, 7)
    expect(minimo).toMatchObject({
      motivo: 'Sin motivo',
      diagnosticoTexto: 'Sin diagnóstico',
      tipoDiagnostico: 'PRESUNTIVO',
      listaPlan: [],
      listaEstudios: [],
    })
  })
})

describe('mapConsultaBackendToFrontend', () => {
  const delServidor: ConsultaBackend = {
    idConsulta: 9,
    idPaciente: 42,
    fecha: '2026-03-05',
    hora: '09:30:00',
    motivo: 'Fiebre',
    enfermedadActual: 'Tres días de evolución',
    peso: 15.2,
    talla: 98,
    temperatura: 38.5,
    fc: 110,
    fr: 24,
    spo2: 97,
    diagnosticoTexto: 'J00 - Rinofaringitis aguda',
    tipoDiagnostico: 'DEFINITIVO',
    usuario: 'medico.prueba',
  }

  it('sin respaldo JSON reconstruye la consulta desde las columnas', () => {
    const local = mapConsultaBackendToFrontend(delServidor)
    expect(local.id).toBe('consulta-9')
    expect(local.signosVitales).toMatchObject({ peso: 15.2, talla: 98, spo2: 97 })
    expect(local.diagnostico?.principal?.tipo).toBe('Definitivo')
    expect(local.sincronizado).toBe(true)
  })

  it('con respaldo JSON conserva el id local, para no duplicar la consulta al descargar', () => {
    const local = mapConsultaBackendToFrontend({ ...delServidor, jsonCompleto: consultaLocal })
    expect(local.id).toBe('consulta-local-1')
    expect(local.diagnostico?.principal?.cie10).toBe('J00')
    expect(local.referenciaHospital).toBe(true)
  })
})
