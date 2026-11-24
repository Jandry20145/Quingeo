import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db } from '../../db/db';
import type { Paciente } from '../../models/Paciente';
import { actualizarPaciente } from '../../services/dbPacienteService';
import { syncService } from '../../services/syncService';
import { validarCedulaEcuatoriana } from '../../utils/cedula.utils';
import { partirNombre } from '../../utils/nombres.utils';

interface Formulario {
  tipoIdentificacion: string;
  cedula: string;
  primerNombre: string;
  segundoNombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  fechaNacimiento: string;
  sexo: string;
  tipoSangre: string;
  nombreResponsable: string;
  parentesco: string;
  telefonoContacto: string;
  domicilioActual: string;
}

const TIPOS_SANGRE = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
const PARENTESCOS = ['Madre', 'Padre', 'Abuelo/a', 'Tío/a', 'Hermano/a', 'Otro/Tutor'];

function aFormulario(p: Paciente): Formulario {
  const nombres = partirNombre(p.nombres);
  const apellidos = partirNombre(p.apellidos);
  return {
    tipoIdentificacion: p.tipoIdentificacion || 'CEDULA',
    cedula: p.cedula || '',
    primerNombre: p.primerNombre ?? nombres.primero,
    segundoNombre: p.segundoNombre ?? nombres.segundo,
    apellidoPaterno: p.apellidoPaterno ?? apellidos.primero,
    apellidoMaterno: p.apellidoMaterno ?? apellidos.segundo,
    fechaNacimiento: p.fechaNacimiento || '',
    sexo: p.sexo || '',
    tipoSangre: p.tipoSangre || '',
    nombreResponsable: p.filiacion?.nombreResponsable || '',
    parentesco: p.filiacion?.parentesco || '',
    telefonoContacto: p.filiacion?.telefonoContacto || '',
    domicilioActual: p.filiacion?.domicilioActual || '',
  };
}

function validar(f: Formulario): Record<string, string> {
  const errores: Record<string, string> = {};
  if (!f.primerNombre.trim()) errores.primerNombre = 'Ingrese el primer nombre.';
  if (!f.apellidoPaterno.trim()) errores.apellidoPaterno = 'Ingrese el apellido paterno.';
  if (f.tipoIdentificacion === 'CEDULA' && f.cedula && !validarCedulaEcuatoriana(f.cedula)) {
    errores.cedula = 'La cédula no es válida.';
  }
  if (f.fechaNacimiento && f.fechaNacimiento > new Date().toISOString().split('T')[0]) {
    errores.fechaNacimiento = 'La fecha de nacimiento no puede ser futura.';
  }
  return errores;
}

export default function ActualizarPaciente() {
  const { uuid } = useParams();
  const navigate = useNavigate();
  const [paciente, setPaciente] = useState<Paciente | null | undefined>(undefined);
  const [form, setForm] = useState<Formulario | null>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let activo = true;
    (uuid ? db.pacientes.get(uuid) : Promise.resolve(undefined)).then(encontrado => {
      if (!activo) return;
      setPaciente(encontrado ?? null);
      setForm(encontrado ? aFormulario(encontrado) : null);
    });
    return () => { activo = false; };
  }, [uuid]);

  if (paciente === undefined) {
    return <p className="text-muted">Cargando paciente…</p>;
  }
  if (paciente === null || !form) {
    return (
      <div className="alert alert-warning">
        No se encontró el paciente en este equipo.{' '}
        <button className="btn btn-link p-0 align-baseline" onClick={() => navigate('/pacientes/consulta')}>Volver a la lista</button>
      </div>
    );
  }

  const cambiar = (campo: keyof Formulario) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [campo]: e.target.value });

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorGeneral('');
    const encontrados = validar(form);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setGuardando(true);
    try {
      await actualizarPaciente({
        ...paciente,
        tipoIdentificacion: form.tipoIdentificacion,
        cedula: form.cedula.trim(),
        // Se guardan las cuatro partes y también el texto completo que usan las demás pantallas.
        primerNombre: form.primerNombre.trim(),
        segundoNombre: form.segundoNombre.trim(),
        apellidoPaterno: form.apellidoPaterno.trim(),
        apellidoMaterno: form.apellidoMaterno.trim(),
        nombres: `${form.primerNombre} ${form.segundoNombre}`.replace(/\s+/g, ' ').trim(),
        apellidos: `${form.apellidoPaterno} ${form.apellidoMaterno}`.replace(/\s+/g, ' ').trim(),
        fechaNacimiento: form.fechaNacimiento,
        sexo: form.sexo,
        tipoSangre: form.tipoSangre,
        filiacion: {
          ...(paciente.filiacion ?? {}),
          ...(form.nombreResponsable.trim() !== (paciente.filiacion?.nombreResponsable ?? '')
            ? { primerNombre: undefined, segundoNombre: undefined, primerApellido: undefined, segundoApellido: undefined }
            : {}),
          nombreResponsable: form.nombreResponsable.trim(),
          parentesco: form.parentesco,
          telefonoContacto: form.telefonoContacto.trim(),
          domicilioActual: form.domicilioActual.trim(),
        },
      });
      // Si hay conexión se sube enseguida; si no, queda en la cola.
      syncService.syncUp().catch(() => undefined);
      navigate('/pacientes/consulta');
    } catch (err) {
      setErrorGeneral(err instanceof Error ? err.message : 'No se pudo guardar el paciente.');
    } finally {
      setGuardando(false);
    }
  };

  const campo = (id: keyof Formulario, etiqueta: string, tipo = 'text', extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="col-md-6">
      <label htmlFor={id} className="form-label">{etiqueta}</label>
      <input id={id} type={tipo} className={`form-control ${errores[id] ? 'is-invalid' : ''}`}
        value={form[id]} onChange={cambiar(id)} {...extra} />
      {errores[id] && <div className="invalid-feedback">{errores[id]}</div>}
    </div>
  );

  return (
    <div className="pantalla-media">
      <header className="page-header">
        <div>
          <h1>Editar paciente</h1>
          <p>Los cambios se guardan en este equipo y se envían al servidor al sincronizar.</p>
        </div>
      </header>

      <form onSubmit={guardar} noValidate>
        <div className="card p-4 mb-3">
          <h2 className="h5 mb-3">Identificación</h2>
          <div className="row g-3">
            <div className="col-md-6">
              <label htmlFor="tipoIdentificacion" className="form-label">Tipo de identificación</label>
              <select id="tipoIdentificacion" className="form-select" value={form.tipoIdentificacion} onChange={cambiar('tipoIdentificacion')}>
                <option value="CEDULA">Cédula ecuatoriana</option>
                <option value="EXTRANJERO">Documento extranjero</option>
              </select>
            </div>
            {campo('cedula', 'Número de identificación', 'text', { maxLength: 15 })}
            {campo('primerNombre', 'Primer nombre', 'text', { maxLength: 60 })}
            {campo('segundoNombre', 'Segundo nombre', 'text', { maxLength: 60 })}
            {campo('apellidoPaterno', 'Apellido paterno', 'text', { maxLength: 60 })}
            {campo('apellidoMaterno', 'Apellido materno', 'text', { maxLength: 60 })}
            {campo('fechaNacimiento', 'Fecha de nacimiento', 'date')}
            <div className="col-md-3">
              <label htmlFor="sexo" className="form-label">Sexo</label>
              <select id="sexo" className="form-select" value={form.sexo} onChange={cambiar('sexo')}>
                <option value="">Sin especificar</option>
                <option value="Masculino">Masculino</option>
                <option value="Femenino">Femenino</option>
              </select>
            </div>
            <div className="col-md-3">
              <label htmlFor="tipoSangre" className="form-label">Tipo de sangre</label>
              <select id="tipoSangre" className="form-select" value={form.tipoSangre} onChange={cambiar('tipoSangre')}>
                <option value="">Sin especificar</option>
                {TIPOS_SANGRE.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="card p-4 mb-3">
          <h2 className="h5 mb-3">Responsable</h2>
          <div className="row g-3">
            {campo('nombreResponsable', 'Nombre completo del responsable')}
            <div className="col-md-6">
              <label htmlFor="parentesco" className="form-label">Parentesco</label>
              <select id="parentesco" className="form-select" value={form.parentesco} onChange={cambiar('parentesco')}>
                <option value="">Sin especificar</option>
                {PARENTESCOS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            {campo('telefonoContacto', 'Teléfono de contacto', 'tel', { maxLength: 15 })}
            {campo('domicilioActual', 'Domicilio actual')}
          </div>
        </div>

        {errorGeneral && <div className="alert alert-danger py-2 small" role="alert">{errorGeneral}</div>}

        <div className="d-flex gap-2 justify-content-end">
          <button type="button" className="btn btn-light" onClick={() => navigate('/pacientes/consulta')}>Cancelar</button>
          <button type="submit" className="btn btn-primary" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </div>
  );
}
