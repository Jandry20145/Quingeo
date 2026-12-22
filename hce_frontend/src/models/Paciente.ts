import type { Antecedentes, Consulta } from './Consulta';

/** Responsable o tutor del paciente, tal como lo guarda el formulario de registro. */
export interface Filiacion {
  nombreResponsable?: string;
  // Partes del nombre, cuando se conocen por separado (registro o servidor)
  primerNombre?: string;
  segundoNombre?: string;
  primerApellido?: string;
  segundoApellido?: string;
  parentesco?: string;
  telefonoContacto?: string;
  nivelEducativoResponsable?: string;
  domicilioActual?: string;
  provincia?: string;
  canton?: string;
  parroquia?: string;
}

/** Tutor tal como llega del servidor en la descarga. */
export interface TutorServidor {
  primerNombre?: string;
  segundoNombre?: string;
  primerApellido?: string;
  segundoApellido?: string;
  parentesco?: string;
  telefono?: string;
  direccion?: string;
}

export interface Paciente {
  /* ================= IDENTIDAD ================= */
  id?: string;                // Identificador histórico del registro local
  uuidOffline?: string;       // Clave en IndexedDB y en la sincronización
  idPaciente?: number;        // Id del servidor (falta mientras no se sincroniza)
  cedula: string;
  tipoIdentificacion?: string;

  /* ================= NOMBRE ================= */
  nombres: string;
  apellidos: string;
  primerNombre?: string;
  segundoNombre?: string;
  apellidoPaterno?: string;
  apellidoMaterno?: string;

  /* ================= DATOS PERSONALES ================= */
  fechaNacimiento: string;
  fechaCreacion?: string;
  edad?: string | { años?: number; meses?: number };
  sexo: string;
  tipoSangre?: string;
  anioEscolar?: string | null;
  grupoEtnico?: string;
  provincia?: string;
  canton?: string;
  parroquia?: string;
  filiacion?: Filiacion | null;
  tutor?: TutorServidor;

  /* ================= HISTORIA CLÍNICA ================= */
  antecedentes?: Antecedentes;
  historiaClinica?: Consulta[];
}
