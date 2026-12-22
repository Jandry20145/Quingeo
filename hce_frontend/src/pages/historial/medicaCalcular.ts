import { type Apgar } from "../historial/MedicalTypes";
import type { Medida, SignosVitalesFormulario } from "../../models/Consulta";
import { OMS_LMS, type FilaLMS } from "../../data/omsLms";
import { fechaISO } from "../../utils/fecha.utils";

export const calcularApgar = (a: Apgar) => a.apariencia + a.pulso + a.reflejos + a.tonoMuscular + a.respiracion;
export const validarFechaNoFutura = (fecha: string) => {
    const hoy = new Date().toISOString().split('T')[0];
    return fecha <= hoy;
};
export const calcularEdadMeses = (fechaNacimiento: string) => {
    if (!fechaNacimiento) return 0;
    const nac = new Date(fechaNacimiento);
    const hoy = new Date();
    let meses = (hoy.getFullYear() - nac.getFullYear()) * 12;
    meses += hoy.getMonth() - nac.getMonth();
    return meses <= 0 ? 0 : meses;
};


/** Edad en meses con decimales, como la usa la OMS (días / 30,4375). `null` si falta o es futura. */
export const edadMesesOMS = (fechaNacimiento?: string, fechaMedicion?: string): number | null => {
    const nacimiento = Date.parse(`${fechaISO(fechaNacimiento)}T00:00:00Z`);
    const hoy = new Date();
    const medicion = Date.parse(`${fechaISO(fechaMedicion) ?? `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`}T00:00:00Z`);
    const dias = (medicion - nacimiento) / 86_400_000;
    return dias >= 0 ? dias / 30.4375 : null;
};

const BIEN = 'text-success fw-bold';
const ATENCION = 'text-warning fw-bold';
const ALERTA = 'text-danger fw-bold';
const NEUTRO = 'text-secondary';

export type Indicador = 'Peso/Edad' | 'Talla/Edad' | 'IMC/Edad';
const TABLAS: Record<Indicador, string> = { 'Peso/Edad': 'wfa', 'Talla/Edad': 'lhfa', 'IMC/Edad': 'bmi' };
/** Más allá de estos valores la OMS considera la medida un probable error. */
const LIMITES: Record<Indicador, [number, number]> = { 'Peso/Edad': [-6, 5], 'Talla/Edad': [-6, 6], 'IMC/Edad': [-5, 5] };
/** Último mes con referencia: peso hasta los 10 años; talla e IMC hasta los 19. */
const EDAD_MAXIMA: Record<Indicador, number> = { 'Peso/Edad': 120, 'Talla/Edad': 228, 'IMC/Edad': 228 };

const sexoOMS = (sexo?: string): 'M' | 'F' | null => {
    const s = (sexo ?? '').trim().toLowerCase();
    if (['m', 'masculino', 'hombre'].includes(s)) return 'M';
    if (['f', 'femenino', 'mujer'].includes(s)) return 'F';
    return null;
};

const lmsEnEdad = (filas: FilaLMS[], meses: number): [number, number, number] => {
    let i = Math.min(Math.floor(meses), filas.length - 2);
    // Entre los meses 23 y 24 la tabla pasa de medir acostado a medir de pie: se prolonga
    // la serie de los menores de 2 años en vez de mezclar las dos.
    if (i === 23 && meses > 23) i = 22;
    const [x, l, m, s] = filas[i];
    const [, l2, m2, s2] = filas[i + 1];
    const t = meses - x;
    return [l + t * (l2 - l), m + t * (m2 - m), s + t * (s2 - s)];
};

const puntuacionZ = ([L, M, S]: [number, number, number], valor: number, ajustarExtremos: boolean): number => {
    const z = L === 0 ? Math.log(valor / M) / S : (Math.pow(valor / M, L) - 1) / (L * S);
    if (!ajustarExtremos || Math.abs(z) <= 3) return z;
    // Peso e IMC: más allá de ±3 la OMS mide en distancias entre 2 y 3 desviaciones.
    const valorEn = (n: number) => L === 0 ? M * Math.exp(S * n) : M * Math.pow(1 + L * S * n, 1 / L);
    const signo = Math.sign(z);
    const tres = valorEn(3 * signo);
    return 3 * signo + (valor - tres) / Math.abs(tres - valorEn(2 * signo));
};

const clasificar = (tipo: Indicador, z: number, meses: number): [string, string] => {
    if (tipo === 'Talla/Edad') {
        if (z < -3) return ['Baja talla severa', ALERTA];
        if (z < -2) return ['Baja talla', ALERTA];
        if (z > 3) return ['Talla muy alta', ATENCION];
        return ['Talla normal', BIEN];
    }
    if (tipo === 'Peso/Edad') {
        if (z < -3) return ['Bajo peso severo', ALERTA];
        if (z < -2) return ['Bajo peso', ALERTA];
        // El peso para la edad no diagnostica sobrepeso: para eso está el IMC.
        if (z > 1) return ['Peso elevado: valorar con el IMC', ATENCION];
        return ['Peso adecuado', BIEN];
    }
    if (meses < 60) {
        if (z < -3) return ['Emaciación severa', ALERTA];
        if (z < -2) return ['Emaciación', ALERTA];
        if (z > 3) return ['Obesidad', ALERTA];
        if (z > 2) return ['Sobrepeso', ATENCION];
        if (z > 1) return ['Riesgo de sobrepeso', ATENCION];
        return ['Normal', BIEN];
    }
    if (z < -3) return ['Delgadez severa', ALERTA];
    if (z < -2) return ['Delgadez', ALERTA];
    if (z > 2) return ['Obesidad', ALERTA];
    if (z > 1) return ['Sobrepeso', ATENCION];
    return ['Normal', BIEN];
};

/** Puntuación Z según las tablas de la OMS para la edad y el sexo. */
export const obtenerZScore = (tipo: Indicador, valor: number, meses: number | null, sexo?: string): Medida => {
    if (!(valor > 0)) return { valor: '', interpretacion: '', color: '' };
    const s = sexoOMS(sexo);
    if (meses === null) return { valor: '', interpretacion: 'Falta la fecha de nacimiento', color: NEUTRO };
    if (!s) return { valor: '', interpretacion: 'Falta el sexo del paciente', color: NEUTRO };
    if (meses > EDAD_MAXIMA[tipo]) {
        return { valor: '', interpretacion: `Sin referencia desde los ${EDAD_MAXIMA[tipo] / 12} años`, color: NEUTRO };
    }
    const z = puntuacionZ(lmsEnEdad(OMS_LMS[`${TABLAS[tipo]}_${s}`], meses), valor, tipo !== 'Talla/Edad');
    const texto = `${z >= 0.005 ? '+' : ''}${z.toFixed(2).replace(/^-0\.00$/, '0.00')} DE`;
    const [minimo, maximo] = LIMITES[tipo];
    const [interpretacion, color] = z < minimo || z > maximo ? ['Valor improbable: revise la medida', ALERTA] : clasificar(tipo, z, meses);
    return { valor: texto, interpretacion, color };
};

export const imcDe = (peso: number, tallaCm: number) => peso > 0 && tallaCm > 0 ? peso / (tallaCm / 100) ** 2 : 0;

/**
 * IMC con su lectura. Hasta los 19 años se interpreta con la puntuación Z para la edad y el
 * sexo; los puntos de corte fijos (18,5, 25 y 30) solo valen para adultos.
 */
export const calcularIMC = (peso: number, tallaCm: number, meses: number | null, sexo?: string): Medida => {
    const imc = imcDe(peso, tallaCm);
    if (!imc) return { valor: '', interpretacion: '', color: '' };
    const valor = imc.toFixed(2);
    if (meses === null || meses <= EDAD_MAXIMA['IMC/Edad']) {
        const { interpretacion, color } = obtenerZScore('IMC/Edad', imc, meses, sexo);
        return { valor, interpretacion, color };
    }
    if (imc < 18.5) return { valor, interpretacion: 'Bajo peso', color: ALERTA };
    if (imc < 25) return { valor, interpretacion: 'Normal', color: BIEN };
    if (imc < 30) return { valor, interpretacion: 'Sobrepeso', color: ATENCION };
    return { valor, interpretacion: 'Obesidad', color: ALERTA };
};

/** Lectura de la escala de Glasgow (3 a 15; más bajo es más grave). */
export const interpretarGlasgow = (puntaje: number): string => {
    if (!Number.isInteger(puntaje) || puntaje < 3 || puntaje > 15) return '';
    if (puntaje === 15) return 'Normal';
    if (puntaje >= 13) return 'Alteración leve';
    if (puntaje >= 9) return 'Alteración moderada';
    return 'Alteración grave';
};

/** Campos numéricos con los límites que delatan un error de digitación, no valores normales. */
export const CAMPOS_VITALES: Array<{ id: Exclude<keyof SignosVitalesFormulario, 'aspectoGeneral'>; label: string; min: number; max: number; entero?: boolean }> = [
    { id: 'peso', label: 'Peso (kg)', min: 0.3, max: 300 },
    { id: 'talla', label: 'Talla (cm)', min: 20, max: 230 },
    { id: 'perimetroCefalico', label: 'P. cefálico (cm)', min: 15, max: 70 },
    { id: 'temperatura', label: 'Temperatura (°C)', min: 25, max: 45 },
    { id: 'fc', label: 'Frec. cardíaca', min: 0, max: 350, entero: true },
    { id: 'fr', label: 'Frec. respiratoria', min: 0, max: 200, entero: true },
    { id: 'paSistolica', label: 'PA sistólica', min: 0, max: 300, entero: true },
    { id: 'paDiastolica', label: 'PA diastólica', min: 0, max: 250, entero: true },
    { id: 'spo2', label: 'SpO₂ (%)', min: 0, max: 100, entero: true },
    { id: 'glasgow', label: 'Glasgow', min: 3, max: 15, entero: true },
];

/** Primer signo vital fuera de rango, con el mensaje para el usuario. Los vacíos no cuentan. */
export const errorEnVitales = (vitales: Partial<SignosVitalesFormulario>) => {
    for (const { id, label, min, max, entero } of CAMPOS_VITALES) {
        const escrito = String(vitales[id] ?? '').trim();
        if (!escrito) continue;
        const n = Number(escrito);
        if (!(n >= min && n <= max)) return { id, mensaje: `${label}: debe estar entre ${String(min).replace('.', ',')} y ${max}.` };
        if (entero && !Number.isInteger(n)) return { id, mensaje: `${label}: escriba un número entero.` };
    }
    return null;
};
