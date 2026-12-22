// Consulta tal como se guarda en este equipo (IndexedDB) y viaja como respaldo JSON al servidor.
//
// Los formularios clínicos son flexibles: varios bloques son mapas de casillas marcadas
// (`Record<string, boolean>`) cuyos nombres pueden cambiar sin afectar a la sincronización.

export type TipoDiagnostico = 'Presuntivo' | 'Definitivo';

export interface Diagnostico {
  id?: string;
  cie10: string;
  descripcion: string;
  tipo: TipoDiagnostico;
}

export interface ResultadoExamen {
  id?: string;
  examen?: string;
  tipo?: string;
  resultado?: string;
  fecha?: string;
}

export interface PlanFarmacologico {
  esquema: string;
  viaVenosa: string;
  viaOral: string;
}

export interface PlanNoFarmacologico {
  hidratacion: boolean;
  dieta: boolean;
  oxigeno: boolean;
  fisio: boolean;
  otros: string;
}

/** Signos vitales: texto en el formulario, número cuando se reconstruyen desde el servidor. */
type Valor = string | number;
export interface SignosVitales {
  peso?: Valor;
  talla?: Valor;
  temperatura?: Valor;
  fc?: Valor;
  fr?: Valor;
  spo2?: Valor;
  paSistolica?: Valor;
  paDiastolica?: Valor;
  perimetroCefalico?: Valor;
  glasgow?: Valor;
  aspectoGeneral?: string;
}

/** Resultado de una medida con su lectura (IMC, puntuación Z). */
export interface Medida {
  valor: string;
  interpretacion?: string;
  categoria?: string;
  color?: string;
}

/** Signos vitales tal como los mantiene el formulario de la consulta. */
export type SignosVitalesFormulario = Record<
  'peso' | 'talla' | 'temperatura' | 'fc' | 'fr' | 'spo2' | 'paSistolica' | 'paDiastolica' | 'perimetroCefalico' | 'glasgow' | 'aspectoGeneral',
  string
>;

/** Examen segmentario: en cada sección, los hallazgos marcados. */
export interface ExamenSegmentario {
  aspecto: Record<string, boolean>;
  piel: Record<string, boolean>;
  cabeza: Record<string, boolean>;
  cabezaOtros: string;
  cardio: Record<string, boolean>;
  abdomen: Record<string, boolean>;
  neuro: Record<string, boolean>;
}

export type SeccionSegmentario = Exclude<keyof ExamenSegmentario, 'cabezaOtros'>;

export interface ExamenFisico {
  vitales?: SignosVitales;
  segmentario?: Partial<ExamenSegmentario>;
  evolucion?: string;
  nutricion?: Record<string, Medida | undefined>;
}

export interface CierreConsulta {
  referenciaHospital: boolean;
  motivoReferencia: string;
}

export interface DiagnosticoConsulta {
  principal?: Partial<Diagnostico>;
  secundarios?: Diagnostico[];
  estudios?: string | string[];
  resultados?: ResultadoExamen[];
  plan?: {
    farmacologico?: Partial<PlanFarmacologico>;
    noFarmacologico?: Partial<PlanNoFarmacologico>;
  };
  pronostico?: string;
  proximaCita?: string;
  impresion?: string;
  cierre?: CierreConsulta;
}

export interface AntecedentesPersonales {
  enfermedadesCronicas?: Record<string, boolean>;
  hospitalizaciones?: { tiene: boolean; descripcion: string; fecha: string };
  cirugias?: { tiene: boolean; descripcion: string; fecha: string };
  alergias?: { tiene: boolean; descripcion: string };
  familiares?: Record<string, boolean>;
  descripcionCronicas?: string;
  descripcionOtrasCronicas?: string;
}

export interface Antecedentes {
  perinatales?: {
    productoGestacion?: string;
    edadGestacional?: number | '';
    viaParto?: string;
    pesoNacimiento?: number | '';
    tallaNacimiento?: number | '';
    apgar?: Record<string, number>;
    checksComplicaciones?: Record<string, boolean>;
    descripcionComplicaciones?: string;
  };
  vacunacion?: { estado?: string; vacunas?: Record<string, unknown> };
  personales?: AntecedentesPersonales;
  desarrollo?: { hitos?: Record<string, unknown>; alimentacion?: Record<string, unknown> };
}

export interface Consulta {
  id: string;
  fecha: string;
  hora: string;
  motivo?: string;
  motivoConsulta?: string;
  enfermedadActual?: string;
  antecedentes?: Antecedentes;
  examenFisico?: ExamenFisico;
  signosVitales?: SignosVitales;
  diagnostico?: DiagnosticoConsulta;
  referenciaHospital?: boolean;
  motivoReferencia?: string;
  usuario?: string;
  sincronizado?: boolean;
  estado?: string;
  // Campos de versiones anteriores que aún pueden venir en consultas antiguas
  planTratamiento?: { receta?: string };
  estudiosSolicitados?: string;
}
