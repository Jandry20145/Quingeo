// Pacientes inventados para la demostración. Los identificadores empiezan por DEMO a propósito:
// una cédula con formato válido podría pertenecer a una persona real.
import type { AntecedentesPersonales, Consulta } from '../models/Consulta';
import type { Paciente } from '../models/Paciente';
import { fechaHoy } from '../utils/fecha.utils';

const dosCifras = (n: number) => String(n).padStart(2, '0');
const enDias = (dias: number) => { const f = new Date(); f.setDate(f.getDate() + dias); return f; };
const iso = (f: Date) => `${f.getFullYear()}-${dosCifras(f.getMonth() + 1)}-${dosCifras(f.getDate())}`;
/** Fecha de nacimiento de quien hoy tiene esos meses (y unos días). */
const haceMeses = (meses: number) => { const f = new Date(); f.setDate(1); f.setMonth(f.getMonth() - meses); return iso(f); };

type Ficha = [nombres: [string, string], apellidos: [string, string], meses: number, sexo: string, sangre: string, escolar: string | null,
  lugar: [string, string, string], tutor: [string, string, string, string], parentesco: string];

const FICHAS: Ficha[] = [
  [['Emilia', 'Sofía'], ['Torres', 'Vega'], 50, 'Femenino', 'O+', 'Inicial 2', ['Azuay', 'Cuenca', 'Baños'], ['Carolina', '', 'Vega', 'Mora'], 'Madre'],
  [['Mateo', ''], ['Andrade', 'Ruiz'], 98, 'Masculino', 'A+', '4to Básica', ['Pichincha', 'Quito', 'CALDERÓN'], ['Jorge', 'Luis', 'Andrade', 'Paz'], 'Padre'],
  [['Valentina', ''], ['Quishpe', 'Lema'], 11, 'Femenino', 'O+', null, ['Tungurahua', 'Ambato', 'AMBATO'], ['Rosa', 'María', 'Lema', 'Toapanta'], 'Madre'],
  [['Thiago', 'Andrés'], ['Mora', 'Cedeño'], 29, 'Masculino', 'B+', null, ['Guayas', 'Guayaquil', 'GUAYAQUIL'], ['Gabriela', '', 'Cedeño', 'Loor'], 'Madre'],
  [['Isabella', ''], ['Paredes', 'León'], 75, 'Femenino', 'A-', '2do Básica', ['Loja', 'Loja', 'EL CISNE'], ['Marta', '', 'León', 'Ríos'], 'Abuelo/a'],
  [['Samuel', 'David'], ['Guamán', 'Chicaiza'], 146, 'Masculino', 'O-', '8vo Básica', ['Azuay', 'Cuenca', 'Bellavista'], ['Luis', '', 'Guamán', 'Sisa'], 'Padre'],
];

interface Visita {
  paciente: number; dias: number; hora: string; motivo: string; relato: string; cie10: string; diagnostico: string; definitivo?: boolean;
  peso: string; talla: string; temperatura: string; fc: string; fr: string; spo2: string; evolucion: string; plan: string; cuidados: string;
  control?: number; personales?: AntecedentesPersonales;
}
const PENICILINA = { alergias: { tiene: true, descripcion: 'Penicilina: ronchas en la piel a los 2 años' } };
const MANI = { alergias: { tiene: true, descripcion: 'Maní: hinchazón de labios' } };
const ASMA = { enfermedadesCronicas: { Asma: true, Diabetes: false, Cardiopatías: false, Epilepsia: false, Otros: false }, alergias: { tiene: false, descripcion: '' } };

const VISITAS: Visita[] = [
  { paciente: 1, dias: -96, hora: '10:20', motivo: 'Congestión nasal', relato: 'Secreción clara desde hace tres días, sin fiebre.', cie10: 'J00', diagnostico: 'Nasofaringitis aguda (resfriado común)', peso: '15.6', talla: '101', temperatura: '36.8', fc: '102', fr: '24', spo2: '98', evolucion: 'Buen estado general. Secreción nasal clara.', plan: '', cuidados: 'Lavados nasales y líquidos', personales: PENICILINA },
  { paciente: 2, dias: -32, hora: '09:10', motivo: 'Tos nocturna y silbido al respirar', relato: 'Tos seca desde hace cinco días, peor de madrugada y al correr.', cie10: 'J45', diagnostico: 'Asma', definitivo: true, peso: '25.4', talla: '127', temperatura: '36.7', fc: '98', fr: '26', spo2: '95', evolucion: 'Sibilancias al final de la espiración. Sin dificultad para hablar.', plan: 'Broncodilatador inhalado con aerocámara, según el plan de acción entregado.', cuidados: 'Evitar humo y polvo', control: -2, personales: ASMA },
  { paciente: 3, dias: -6, hora: '15:40', motivo: 'Diarrea y vómito', relato: 'Cuatro deposiciones líquidas desde ayer. Acepta el pecho.', cie10: 'A09', diagnostico: 'Gastroenteritis y colitis de origen no especificado', peso: '8.8', talla: '73', temperatura: '37.4', fc: '128', fr: '34', spo2: '98', evolucion: 'Mucosas húmedas. Sin signos de deshidratación.', plan: 'Suero de rehidratación oral después de cada deposición.', cuidados: 'Continuar la lactancia', control: 1 },
  { paciente: 4, dias: -3, hora: '11:05', motivo: 'Ronchas con picazón', relato: 'Fiebre y vesículas que empezaron en el tronco hace dos días.', cie10: 'B01', diagnostico: 'Varicela', definitivo: true, peso: '12.9', talla: '90', temperatura: '38.1', fc: '118', fr: '28', spo2: '98', evolucion: 'Vesículas en distintas etapas. Sin infección agregada.', plan: 'Paracetamol si hay fiebre, según el peso.', cuidados: 'Uñas cortas y reposo en casa', control: 4 },
  { paciente: 5, dias: 0, hora: '08:15', motivo: 'Dolor de garganta', relato: 'Dolor al tragar desde ayer. Sin tos.', cie10: 'J02', diagnostico: 'Faringitis aguda', peso: '20.3', talla: '116', temperatura: '37.9', fc: '104', fr: '22', spo2: '98', evolucion: 'Faringe enrojecida, sin placas.', plan: 'Paracetamol si hay dolor o fiebre, según el peso.', cuidados: 'Líquidos y alimentos blandos', control: 7, personales: MANI },
  { paciente: 1, dias: 0, hora: '08:50', motivo: 'Fiebre y congestión nasal', relato: 'Fiebre desde anoche, con secreción nasal y poco apetito.', cie10: 'J06', diagnostico: 'Infecciones agudas de las vías respiratorias superiores', peso: '16.2', talla: '103', temperatura: '38.2', fc: '114', fr: '26', spo2: '97', evolucion: 'Buen estado general. Oídos y pulmones sin hallazgos.', plan: 'Paracetamol si hay fiebre, según el peso.', cuidados: 'Lavados nasales y líquidos', control: 3, personales: PENICILINA },
];

export const USUARIOS_DEMO = [
  { idPersonal: 1, username: 'admin', nombres: 'Andrés', apellidos: 'Villacís', cargo: 'admin' },
  { idPersonal: 2, username: 'medico', nombres: 'Daniela', apellidos: 'Salazar', cargo: 'medico' },
  { idPersonal: 3, username: 'posgrado', nombres: 'Nicolás', apellidos: 'Benítez', cargo: 'posgradista' },
];

const uuidPaciente = (n: number) => `demo-paciente-${n}`;

export function pacientesDemo(): Array<Partial<Paciente>> {
  return FICHAS.map(([nombres, apellidos, meses, sexo, tipoSangre, anioEscolar, lugar, tutor, parentesco], i) => ({
    idPaciente: i + 1,
    uuidOffline: uuidPaciente(i + 1),
    cedula: `DEMO-000${i + 1}`,
    tipoIdentificacion: 'EXTRANJERO',
    primerNombre: nombres[0], segundoNombre: nombres[1], apellidoPaterno: apellidos[0], apellidoMaterno: apellidos[1],
    fechaNacimiento: haceMeses(meses), fechaCreacion: iso(enDias(-120 + i * 9)), sexo, tipoSangre, anioEscolar,
    provincia: lugar[0], canton: lugar[1], parroquia: lugar[2],
    tutor: { primerNombre: tutor[0], segundoNombre: tutor[1], primerApellido: tutor[2], segundoApellido: tutor[3], parentesco, telefono: `099000000${i + 1}`, direccion: 'Dirección de ejemplo' },
  }));
}

export function consultasDemo() {
  return VISITAS.map((v, i) => {
    const jsonCompleto: Consulta = {
      id: `demo-consulta-${i + 1}`,
      fecha: fechaHoy(enDias(v.dias)),
      hora: v.hora,
      motivo: v.motivo,
      enfermedadActual: v.relato,
      antecedentes: {
        perinatales: { productoGestacion: 'Única', edadGestacional: 39, viaParto: 'Vaginal', pesoNacimiento: 3200, tallaNacimiento: 49, apgar: { apariencia: 1, pulso: 2, reflejos: 2, tonoMuscular: 2, respiracion: 2 } },
        vacunacion: { estado: 'Completo para la edad', vacunas: {} },
        personales: { alergias: { tiene: false, descripcion: '' }, ...v.personales },
      },
      examenFisico: {
        vitales: { peso: v.peso, talla: v.talla, temperatura: v.temperatura, fc: v.fc, fr: v.fr, spo2: v.spo2 },
        evolucion: v.evolucion,
      },
      diagnostico: {
        principal: { cie10: v.cie10, descripcion: v.diagnostico, tipo: v.definitivo ? 'Definitivo' : 'Presuntivo' },
        secundarios: [], estudios: '', resultados: [],
        plan: {
          farmacologico: { esquema: v.plan, viaVenosa: '', viaOral: '' },
          noFarmacologico: { hidratacion: false, dieta: false, oxigeno: false, fisio: false, otros: v.cuidados },
        },
        pronostico: 'Bueno',
        proximaCita: v.control === undefined ? '' : iso(enDias(v.control)),
        impresion: v.relato,
        cierre: { referenciaHospital: false, motivoReferencia: '' },
      },
    };
    return { idConsulta: i + 1, idPaciente: v.paciente, usuario: 'medico', jsonCompleto };
  });
}
