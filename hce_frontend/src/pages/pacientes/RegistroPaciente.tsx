import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { v4 as uuidv4 } from "uuid";
import { DEMO } from "../../config/demo";
import { registrarPaciente } from "../../services/dbPacienteService";
import { useToast } from "../../contexts/ToastContext";
import { db } from "../../db/db";
import { syncService } from "../../services/syncService";
import type { CatalogoItem } from "../../db/db";
import { validarCedulaEcuatoriana } from "../../utils/cedula.utils";
import { edadTexto } from "../../utils/fecha.utils";

type Pestana = 'identificacion' | 'filiacion';

const SOLO_LETRAS = /^[a-zA-ZáéíóúüÁÉÍÓÚÜñÑ'\s-]*$/;
const SOLO_CIFRAS = /^\d*$/;
const TIPOS_SANGRE = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
const ANIOS_ESCOLARES = ['No aplica', 'Inicial 1', 'Inicial 2', '1ro Básica', '2do Básica', '3ro Básica', '4to Básica', '5to Básica', '6to Básica', '7mo Básica', '8vo Básica', '9no Básica', '10mo Básica', '1ro Bachillerato', '2do Bachillerato', '3ro Bachillerato', 'Universidad'];
const CAMPOS_RESPONSABLE = ['primerNombreRes', 'primerApellidoRes', 'parentesco', 'telefonoContacto'];
const OBLIGATORIOS = new Set(['cedula', 'primerNombre', 'primerApellido', 'fechaNacimiento', 'sexo', 'provincia', 'canton', ...CAMPOS_RESPONSABLE]);

const obtenerFechaHoy = () => {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
};

export default function RegistroPaciente() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Pestana>('identificacion');
  const { showSuccessToast, showWarningToast } = useToast();
  const [errorGeneral, setErrorGeneral] = useState('');

  const [tipoIdentificacion, setTipoIdentificacion] = useState<'CEDULA' | 'EXTRANJERO'>('CEDULA');
  const [cedula, setCedula] = useState('');
  const [primerNombre, setPrimerNombre] = useState('');
  const [segundoNombre, setSegundoNombre] = useState('');
  const [primerApellido, setPrimerApellido] = useState('');
  const [segundoApellido, setSegundoApellido] = useState('');
  const [fechaCreacion, setFechaCreacion] = useState(obtenerFechaHoy());
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const edad = edadTexto(fechaNacimiento);
  const [sexo, setSexo] = useState('');
  const [grupoEtnico, setGrupoEtnico] = useState('');
  const [provincia, setProvincia] = useState('');
  const [canton, setCanton] = useState('');
  const [parroquia, setParroquia] = useState('');
  const [tipoSangre, setTipoSangre] = useState('');

  // ================= VALIDAR CÉDULA SEGÚN TIPO =================
  // Extranjero acepta cualquier identificación; la cédula ecuatoriana se valida (módulo 10)
  const validarCedula = (cedulaValor: string) =>
    tipoIdentificacion === 'EXTRANJERO' || validarCedulaEcuatoriana(cedulaValor);

  // ================= 2. DATOS DE FILIACIÓN (RESPONSABLE) =================
  const [primerNombreRes, setPrimerNombreRes] = useState('');
  const [segundoNombreRes, setSegundoNombreRes] = useState('');
  const [primerApellidoRes, setPrimerApellidoRes] = useState('');
  const [segundoApellidoRes, setSegundoApellidoRes] = useState('');
  const [provinciaRes, setProvinciaRes] = useState('');
  const [cantonRes, setCantonRes] = useState('');
  const [parroquiaRes, setParroquiaRes] = useState('');
  const [parentesco, setParentesco] = useState('');
  const [telefonoContacto, setTelefonoContacto] = useState('');
  const [domicilioActual, setDomicilioActual] = useState('');
  const [nivelEducativoResponsable, setNivelEducativoResponsable] = useState('');
  const [anioEscolar, setAnioEscolar] = useState('');

  // LISTAS DESDE CATÁLOGOS LOCALES
  const [provincias, setProvincias] = useState<CatalogoItem[]>([]);
  const [cantonesList, setCantonesList] = useState<CatalogoItem[]>([]);
  const [parroquiasList, setParroquiasList] = useState<CatalogoItem[]>([]);
  const [etnias, setEtnias] = useState<CatalogoItem[]>([]);
  const [sexos, setSexos] = useState<CatalogoItem[]>([]);
  const [tiposSangreList, setTiposSangreList] = useState<CatalogoItem[]>([]);
  const [parentescosList, setParentescosList] = useState<CatalogoItem[]>([]);
  const [nivelesEducativosList, setNivelesEducativosList] = useState<CatalogoItem[]>([]);

  useEffect(() => {
    const cargarCatalogos = async () => {
      try {
        let catalogos = await db.catalogos.toArray();

        const parroquiasActuales = catalogos.filter(c => c.tipo === 'parroquia').length;
        const cantonesActuales = catalogos.filter(c => c.tipo === 'canton').length;
        const provinciasActuales = catalogos.filter(c => c.tipo === 'provincia').length;

        if (navigator.onLine && (catalogos.length === 0 || provinciasActuales < 24 || cantonesActuales < 200 || parroquiasActuales < 1000)) {
          await syncService.syncDown();
          catalogos = await db.catalogos.toArray();
        }

        setProvincias(catalogos.filter(c => c.tipo === 'provincia'));
        setCantonesList(catalogos.filter(c => c.tipo === 'canton'));
        setParroquiasList(catalogos.filter(c => c.tipo === 'parroquia'));
        setEtnias(catalogos.filter(c => c.tipo === 'etnia'));
        setSexos(catalogos.filter(c => c.tipo === 'sexo'));
        setTiposSangreList(catalogos.filter(c => c.tipo === 'tipoSangre'));
        setParentescosList(catalogos.filter(c => c.tipo === 'parentesco'));
        setNivelesEducativosList(catalogos.filter(c => c.tipo === 'nivelEducativo'));
      } catch (err) {
        console.error("Error cargando catálogos", err);
      }
    };
    cargarCatalogos();
  }, []);

  // VALIDACIÓN
  const [errores, setErrores] = useState<Record<string, string>>({});
  const validarFormulario = () => {
    const e: Record<string, string> = {};
    if (!cedula.trim()) e.cedula = 'Escriba el número de identificación.';
    else if (!validarCedula(cedula)) e.cedula = 'Esa cédula no es válida. Revise los 10 dígitos.';
    if (!primerNombre.trim()) e.primerNombre = 'Escriba el primer nombre.';
    if (!primerApellido.trim()) e.primerApellido = 'Escriba el primer apellido.';
    if (!fechaNacimiento) e.fechaNacimiento = 'Elija la fecha de nacimiento.';
    else if (fechaNacimiento > obtenerFechaHoy()) e.fechaNacimiento = 'La fecha de nacimiento no puede ser futura.';
    if (!sexo) e.sexo = 'Elija el sexo.';
    if (!provincia) e.provincia = 'Elija la provincia.';
    if (!canton) e.canton = 'Elija el cantón.';
    if (!primerNombreRes.trim()) e.primerNombreRes = 'Escriba el nombre del responsable.';
    if (!primerApellidoRes.trim()) e.primerApellidoRes = 'Escriba el apellido del responsable.';
    if (!parentesco) e.parentesco = 'Elija el parentesco.';
    if (telefonoContacto.length !== 10) e.telefonoContacto = 'Escriba los 10 dígitos del celular.';
    setErrores(e);
    return e;
  };

  const [guardando, setGuardando] = useState(false);

  const handleGuardarPaciente = async () => {
    if (guardando) return; // Prevenir doble clic

    setErrorGeneral('');
    const primero = Object.keys(validarFormulario())[0];
    if (primero) {
      // Lleva a la pestaña y al campo que falta.
      setActiveTab(CAMPOS_RESPONSABLE.includes(primero) ? 'filiacion' : 'identificacion');
      setTimeout(() => document.getElementById(primero)?.focus());
      return;
    }

    setGuardando(true);

    const nuevoId = uuidv4();
    const nombresPaciente = `${primerNombre.trim()} ${segundoNombre.trim()}`.trim();
    const apellidosPaciente = `${primerApellido.trim()} ${segundoApellido.trim()}`.trim();
    const nombresResponsable = `${primerNombreRes.trim()} ${segundoNombreRes.trim()}`.trim();
    const apellidosResponsable = `${primerApellidoRes.trim()} ${segundoApellidoRes.trim()}`.trim();
    const nombreCompletoResponsable = `${nombresResponsable} ${apellidosResponsable}`.trim();

    const paciente = {
      id: nuevoId,
      cedula, tipoIdentificacion, nombres: nombresPaciente, apellidos: apellidosPaciente,
      // Se conservan por separado para enviarlos al servidor sin tener que adivinar el corte.
      primerNombre: primerNombre.trim(), segundoNombre: segundoNombre.trim(),
      apellidoPaterno: primerApellido.trim(), apellidoMaterno: segundoApellido.trim(),
      fechaCreacion, fechaNacimiento,
      edad,
      sexo, grupoEtnico, provincia, canton, parroquia, tipoSangre,
      anioEscolar: anioEscolar || null,
      filiacion: {
        nombreResponsable: nombreCompletoResponsable,
        primerNombre: primerNombreRes.trim(), segundoNombre: segundoNombreRes.trim(),
        primerApellido: primerApellidoRes.trim(), segundoApellido: segundoApellidoRes.trim(),
        parentesco, telefonoContacto, nivelEducativoResponsable,
        domicilioActual, provincia: provinciaRes, canton: cantonRes, parroquia: parroquiaRes
      },
      historiaClinica: []
    };
    try {
      const guardado = await registrarPaciente(paciente);
      if (guardado.idPaciente) showSuccessToast(`${nombresPaciente} quedó registrado`);
      else showWarningToast(`${nombresPaciente} se guardó en este equipo. Se enviará al volver la conexión.`);
      navigate('/pacientes/consulta');
    } catch (err) {
      setErrorGeneral(err instanceof Error ? err.message : String(err));
    } finally {
      setGuardando(false);
    }
  };

  // Catálogos en cascada: los cantones dependen de la provincia y las parroquias, del cantón.
  const codigoProvincia = (nombre: string) => provincias.find(p => p.nombre === nombre)?.codigo;
  const cantonesDe = (prov: string) => cantonesList.filter(c => prov && String(c.parentId) === String(codigoProvincia(prov)));
  const parroquiasDe = (prov: string, cant: string) => {
    const codigo = cantonesDe(prov).find(c => c.nombre === cant)?.codigo;
    return codigo ? parroquiasList.filter(p => String(p.parentId) === String(codigo)) : [];
  };
  const nombresDe = (items: CatalogoItem[], porDefecto: string[] = []) => items.length > 0 ? items.map(i => i.nombre) : porDefecto;

  const etiqueta = (id: string, texto: string) => (
    <label htmlFor={id} className="form-label">{texto}{OBLIGATORIOS.has(id) && <span className="text-danger" aria-hidden="true"> *</span>}</label>
  );
  const accesibilidad = (id: string) => ({
    id,
    'aria-required': OBLIGATORIOS.has(id) || undefined,
    'aria-invalid': errores[id] ? true : undefined,
    'aria-describedby': errores[id] ? `${id}-error` : undefined,
  });
  const mensajeError = (id: string) => errores[id] && <div className="invalid-feedback d-block" id={`${id}-error`}>{errores[id]}</div>;
  const quitarError = (id: string) => { if (errores[id]) setErrores(previos => ({ ...previos, [id]: "" })); };

  const texto = (id: string, nombre: string, valor: string, cambiar: (v: string) => void, columnas = 'col-sm-6 col-lg-3', permitido = SOLO_LETRAS, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className={columnas}>
      {etiqueta(id, nombre)}
      <input {...accesibilidad(id)} className={`form-control ${errores[id] ? 'is-invalid' : ''}`} value={valor} autoComplete="off" {...extra}
        onChange={e => { if (permitido.test(e.target.value)) { cambiar(e.target.value); quitarError(id); } }} />
      {mensajeError(id)}
    </div>
  );
  const lista = (id: string, nombre: string, valor: string, cambiar: (v: string) => void, opciones: string[], deshabilitada = false) => (
    <div className="col-sm-6 col-lg-4">
      {etiqueta(id, nombre)}
      <select {...accesibilidad(id)} className={`form-select ${errores[id] ? 'is-invalid' : ''}`} value={valor} disabled={deshabilitada}
        onChange={e => { cambiar(e.target.value); quitarError(id); }}>
        <option value="">Seleccione…</option>
        {opciones.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      {mensajeError(id)}
    </div>
  );

  const pestana = (id: Pestana, nombre: string) => (
    <li className="nav-item" role="presentation">
      <button type="button" role="tab" id={`pestana-${id}`} aria-selected={activeTab === id} aria-controls="panel-registro"
        className={`nav-link ${activeTab === id ? 'active' : ''}`} onClick={() => setActiveTab(id)}>{nombre}</button>
    </li>
  );

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Registrar paciente</h1>
          <p>Los campos con <span className="text-danger">*</span> son obligatorios. Sin conexión, el registro se guarda en este equipo.</p>
        </div>
      </header>

      <ul className="nav nav-tabs mb-4" role="tablist">
        {pestana('identificacion', '1. Paciente')}
        {pestana('filiacion', '2. Responsable')}
      </ul>

      <form className="card" noValidate onSubmit={e => { e.preventDefault(); if (activeTab === 'identificacion') setActiveTab('filiacion'); else handleGuardarPaciente(); }}>
        <div className="card-body" role="tabpanel" id="panel-registro" aria-labelledby={`pestana-${activeTab}`}>
          {activeTab === 'identificacion' && (
            <div className="row g-3">
              <div className="col-12"><h2 className="h5">Datos personales</h2></div>
              <div className="col-lg-4">
                {etiqueta('tipoIdentificacion', 'Tipo de identificación')}
                <select id="tipoIdentificacion" className="form-select" value={tipoIdentificacion} onChange={e => { setTipoIdentificacion(e.target.value as 'CEDULA' | 'EXTRANJERO'); setCedula(''); quitarError('cedula'); }}>
                  <option value="CEDULA">Cédula ecuatoriana</option>
                  <option value="EXTRANJERO">Pasaporte o identificación extranjera</option>
                </select>
              </div>
              <div className="col-lg-8">
                {etiqueta('cedula', tipoIdentificacion === 'CEDULA' ? 'Número de cédula' : 'Número de identificación')}
                <input {...accesibilidad('cedula')} className={`form-control ${errores.cedula ? 'is-invalid' : ''}`} value={cedula} autoComplete="off"
                  inputMode={tipoIdentificacion === 'CEDULA' ? 'numeric' : 'text'} maxLength={tipoIdentificacion === 'CEDULA' ? 10 : 20}
                  onChange={e => { if (tipoIdentificacion === 'EXTRANJERO' || /^\d*$/.test(e.target.value)) { setCedula(e.target.value); quitarError('cedula'); } }} />
                {mensajeError('cedula')}
                {DEMO && <div className="form-text">No use una cédula real: elija «Pasaporte o identificación extranjera» y escriba cualquier código.</div>}
              </div>
              {texto('primerNombre', 'Primer nombre', primerNombre, setPrimerNombre)}
              {texto('segundoNombre', 'Segundo nombre', segundoNombre, setSegundoNombre)}
              {texto('primerApellido', 'Primer apellido', primerApellido, setPrimerApellido)}
              {texto('segundoApellido', 'Segundo apellido', segundoApellido, setSegundoApellido)}
              <div className="col-sm-6 col-lg-4">
                {etiqueta('fechaNacimiento', 'Fecha de nacimiento')}
                <input type="date" {...accesibilidad('fechaNacimiento')} className={`form-control ${errores.fechaNacimiento ? 'is-invalid' : ''}`} max={obtenerFechaHoy()}
                  value={fechaNacimiento} onChange={e => { setFechaNacimiento(e.target.value); quitarError('fechaNacimiento'); }} />
                {mensajeError('fechaNacimiento')}
                {edad && <div className="form-text" role="status">{edad}</div>}
              </div>
              {lista('sexo', 'Sexo', sexo, setSexo, nombresDe(sexos, ['Masculino', 'Femenino']))}
              {lista('tipoSangre', 'Tipo de sangre', tipoSangre, setTipoSangre, nombresDe(tiposSangreList, TIPOS_SANGRE))}
              {lista('grupoEtnico', 'Grupo étnico', grupoEtnico, setGrupoEtnico, nombresDe(etnias, ['Mestizo', 'Blanco', 'Indígena', 'Afroecuatoriano']))}
              {lista('anioEscolar', 'Año escolar', anioEscolar, setAnioEscolar, ANIOS_ESCOLARES)}
              <div className="col-sm-6 col-lg-4">
                {etiqueta('fechaCreacion', 'Fecha de apertura de la ficha')}
                <input type="date" id="fechaCreacion" className="form-control" value={fechaCreacion} onChange={e => setFechaCreacion(e.target.value)} />
              </div>
              <div className="col-12 mt-4"><h2 className="h5">Dónde vive</h2></div>
              {lista('provincia', 'Provincia', provincia, v => { setProvincia(v); setCanton(''); setParroquia(''); }, nombresDe(provincias))}
              {lista('canton', 'Cantón', canton, v => { setCanton(v); setParroquia(''); }, nombresDe(cantonesDe(provincia)), !provincia)}
              {lista('parroquia', 'Parroquia', parroquia, setParroquia, nombresDe(parroquiasDe(provincia, canton)), !canton)}
            </div>
          )}
          {activeTab === 'filiacion' && (
            <div className="row g-3">
              <div className="col-12"><h2 className="h5">Madre, padre o tutor</h2></div>
              {texto('primerNombreRes', 'Primer nombre', primerNombreRes, setPrimerNombreRes)}
              {texto('segundoNombreRes', 'Segundo nombre', segundoNombreRes, setSegundoNombreRes)}
              {texto('primerApellidoRes', 'Primer apellido', primerApellidoRes, setPrimerApellidoRes)}
              {texto('segundoApellidoRes', 'Segundo apellido', segundoApellidoRes, setSegundoApellidoRes)}
              {lista('parentesco', 'Parentesco con el paciente', parentesco, setParentesco, nombresDe(parentescosList))}
              {texto('telefonoContacto', 'Teléfono celular (10 dígitos)', telefonoContacto, setTelefonoContacto, 'col-sm-6 col-lg-4', SOLO_CIFRAS, { type: 'tel', inputMode: 'numeric', maxLength: 10 })}
              {lista('nivelEducativo', 'Nivel educativo', nivelEducativoResponsable, setNivelEducativoResponsable, nombresDe(nivelesEducativosList))}
              <div className="col-12 mt-4 d-flex flex-wrap align-items-center justify-content-between gap-2">
                <h2 className="h5">Domicilio del responsable</h2>
                {provincia && (
                  <button type="button" className="btn btn-light btn-sm" onClick={() => { setProvinciaRes(provincia); setCantonRes(canton); setParroquiaRes(parroquia); }}>
                    Usar el mismo lugar del paciente
                  </button>
                )}
              </div>
              {lista('provinciaRes', 'Provincia', provinciaRes, v => { setProvinciaRes(v); setCantonRes(''); setParroquiaRes(''); }, nombresDe(provincias))}
              {lista('cantonRes', 'Cantón', cantonRes, v => { setCantonRes(v); setParroquiaRes(''); }, nombresDe(cantonesDe(provinciaRes)), !provinciaRes)}
              {lista('parroquiaRes', 'Parroquia', parroquiaRes, setParroquiaRes, nombresDe(parroquiasDe(provinciaRes, cantonRes)), !cantonRes)}
              <div className="col-12">
                {etiqueta('domicilioActual', 'Dirección (calles y número)')}
                <textarea id="domicilioActual" className="form-control" rows={2} value={domicilioActual} onChange={e => setDomicilioActual(e.target.value)} />
              </div>
            </div>
          )}
          {errorGeneral && <div className="alert alert-danger mt-3 mb-0" role="alert">{errorGeneral}</div>}
        </div>
        <div className="card-footer d-flex flex-wrap justify-content-end gap-2">
          {activeTab === 'identificacion'
            ? <button key="siguiente" type="submit" className="btn btn-primary">Siguiente: responsable</button>
            : <>
                <button type="button" className="btn btn-light" onClick={() => setActiveTab('identificacion')}>Volver al paciente</button>
                <button key="guardar" type="submit" className="btn btn-primary" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar paciente'}</button>
              </>}
        </div>
      </form>
    </div>
  );
}
