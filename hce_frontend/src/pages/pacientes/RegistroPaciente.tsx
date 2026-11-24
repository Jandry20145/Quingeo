import { useState, useEffect } from 'react';
import { registrarPaciente } from "../../services/dbPacienteService";
import { v4 as uuidv4 } from "uuid";
import { useToast } from "../../contexts/ToastContext";
import { dbHelpers, db } from "../../db/db";
import { syncService } from "../../services/syncService";
import type { CatalogoItem } from "../../db/db";

export default function RegistroPaciente() {
  const [activeTab, setActiveTab] = useState<'identificacion' | 'filiacion'>('identificacion');
  const { showSuccessToast, showWarningToast } = useToast();

  // MODIFICACIÓN 1: El nombre se inicializa vacío y se carga del login
  const [nombreDoctor, setNombreDoctor] = useState("Cargando…");

  useEffect(() => {
    const storedUser = localStorage.getItem('usuarioLogueado');
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      const nombreCompleto = userData.nombres && userData.apellidos 
        ? `${userData.nombres} ${userData.apellidos}` 
        : (userData.nombre || "Usuario");
      
      setNombreDoctor(nombreCompleto);
    }
  }, []);

  // ================= FUNCIÓN AUXILIAR: FECHA DE HOY =================
  const obtenerFechaHoy = () => {
    const hoy = new Date();
    const year = hoy.getFullYear();
    const month = String(hoy.getMonth() + 1).padStart(2, '0');
    const day = String(hoy.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // ================= FUNCIÓN AUXILIAR: VALIDAR CÉDULA ECUATORIANA =================
  const validarCedulaEcuatoriana = (cedula: string) => {
    if (cedula.length !== 10) return false;
    const digits = cedula.split('').map(Number);
    if (digits.some(isNaN)) return false;
    const provincia = Number(cedula.substring(0, 2));
    if (provincia < 1 || provincia > 24) return false;
    const digitoTercero = digits[2];
    if (digitoTercero >= 6) return false;
    const coeficientes = [2, 1, 2, 1, 2, 1, 2, 1, 2];
    let suma = 0;
    for (let i = 0; i < 9; i++) {
      let valor = digits[i] * coeficientes[i];
      if (valor >= 10) valor -= 9;
      suma += valor;
    }
    const digitoVerificadorCalculado = suma % 10 === 0 ? 0 : 10 - (suma % 10);
    return digitoVerificadorCalculado === digits[9];
  };

  // ================= 1. DATOS DE IDENTIFICACIÓN DEL PACIENTE =================
  void validarCedulaEcuatoriana;

  const [tipoIdentificacion, setTipoIdentificacion] = useState<'CEDULA' | 'EXTRANJERO'>('CEDULA');
  const [cedula, setCedula] = useState('');
  const [primerNombre, setPrimerNombre] = useState('');
  const [segundoNombre, setSegundoNombre] = useState('');
  const [primerApellido, setPrimerApellido] = useState('');
  const [segundoApellido, setSegundoApellido] = useState('');
  const [fechaCreacion, setFechaCreacion] = useState(obtenerFechaHoy());
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [edad, setEdad] = useState<{ años: number; meses: number } | null>(null);
  const [mensajeEdad, setMensajeEdad] = useState('');
  const [sexo, setSexo] = useState('');
  const [grupoEtnico, setGrupoEtnico] = useState('');
  const [provincia, setProvincia] = useState('');
  const [canton, setCanton] = useState('');
  const [parroquia, setParroquia] = useState('');
  const [tipoSangre, setTipoSangre] = useState('');

  // ================= VALIDAR CÉDULA SEGÚN TIPO =================
  const validarCedula = (cedulaValor: string) => {
    if (tipoIdentificacion === 'EXTRANJERO') {
      return true; // Extranjero acepta cualquier valor
    }
    // Ecuatoriana: validar módulo 10
    if (cedulaValor.length !== 10) return false;
    const digits = cedulaValor.split('').map(Number);
    if (digits.some(isNaN)) return false;
    const provincia = Number(cedulaValor.substring(0, 2));
    if (provincia < 1 || provincia > 24) return false;
    const digitoTercero = digits[2];
    if (digitoTercero >= 6) return false;
    const coeficientes = [2, 1, 2, 1, 2, 1, 2, 1, 2];
    let suma = 0;
    for (let i = 0; i < 9; i++) {
      let valor = digits[i] * coeficientes[i];
      if (valor >= 10) valor -= 9;
      suma += valor;
    }
    const digitoVerificadorCalculado = suma % 10 === 0 ? 0 : 10 - (suma % 10);
    return digitoVerificadorCalculado === digits[9];
  };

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

  // LÓGICA DE EDAD
  const manejarFechaNacimiento = (fecha: string) => {
    setFechaNacimiento(fecha);
    setMensajeEdad('');
    if (!fecha) { setEdad(null); return; }
    const nacimiento = new Date(fecha);
    const hoy = new Date();
    if (nacimiento.getTime() > hoy.getTime()) {
      setEdad(null);
      setMensajeEdad("La fecha de nacimiento no puede ser mayor a la actual");
      return;
    }
    let anos = hoy.getFullYear() - nacimiento.getFullYear();
    let meses = hoy.getMonth() - nacimiento.getMonth();
    if (meses < 0 || (meses === 0 && hoy.getDate() < nacimiento.getDate())) { anos--; meses += 12; }
    if (hoy.getDate() < nacimiento.getDate()) { meses--; }
    if (meses < 0) { meses += 12; }
    setEdad({ años: anos, meses: meses });
  };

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

    // Validación de Identificación
    if (!cedula.trim()) e.cedula = 'Requerido';
    else if (!validarCedula(cedula)) e.cedula = tipoIdentificacion === 'EXTRANJERO' ? 'Requerido' : 'Cédula inválida';
    if (!primerNombre.trim()) e.primerNombre = 'Requerido';
    if (!primerApellido.trim()) e.primerApellido = 'Requerido';
    if (!fechaNacimiento) e.fechaNacimiento = 'Requerido';
    if (mensajeEdad) e.edad = mensajeEdad;
    if (!sexo) e.sexo = 'Requerido';
    if (!provincia) e.provincia = 'Requerido';
    if (!canton) e.canton = 'Requerido';

    // Validación de Filiación y Contacto
    if (!primerNombreRes.trim()) e.primerNombreRes = 'Requerido';
    if (!primerApellidoRes.trim()) e.primerApellidoRes = 'Requerido';
    if (!parentesco) e.parentesco = 'Requerido';
    if (!telefonoContacto.trim()) e.telefonoContacto = 'Requerido';
    else if (telefonoContacto.length !== 10) e.telefonoContacto = 'Debe tener 10 dígitos';

    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const [guardando, setGuardando] = useState(false);

  const handleGuardarPaciente = async () => {
    if (guardando) return; // Prevenir doble clic

    if (!validarFormulario()) {
      // Determinar en qué pestaña están los errores
      const tieneErroresIdentificacion = errores.cedula || errores.primerNombre || errores.primerApellido || errores.fechaNacimiento || errores.sexo || errores.provincia || errores.canton;
      const tieneErroresFiliacion = errores.primerNombreRes || errores.primerApellidoRes || errores.parentesco || errores.telefonoContacto;

      if (tieneErroresIdentificacion && activeTab !== 'identificacion') {
        setActiveTab('identificacion');
        alert("Por favor complete todos los campos obligatorios en la pestaña 'Datos de Identificación'.");
      } else if (tieneErroresFiliacion && activeTab !== 'filiacion') {
        setActiveTab('filiacion');
        alert("Por favor complete todos los campos obligatorios en la pestaña 'Filiación y Contacto'.");
      } else if (errores.cedula === 'Cédula inválida') {
        alert("Error: Cédula del paciente inválida.");
      } else if (mensajeEdad) {
        alert("Error: " + mensajeEdad);
      } else {
        alert("Por favor complete todos los campos obligatorios marcados con *");
      }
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
      edad: edad ? `${edad.años} años, ${edad.meses} meses` : '',
      sexo, grupoEtnico, provincia, canton, parroquia, tipoSangre,
      anioEscolar: (edad && edad.años < 25) ? anioEscolar : null,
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
      await registrarPaciente(paciente);

      // Mostrar notificación con contador de pacientes pendientes
      const pendingItems = await dbHelpers.getPendingSyncItems();
      if (!navigator.onLine) {
        showWarningToast(`Paciente guardado sin conexión - ${pendingItems.length} paciente(s) pendiente(s) de sincronizar`);
      } else {
        showSuccessToast('Paciente registrado correctamente');
      }

    } catch (err) {
      alert(err instanceof Error ? err.message : String(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Registro de historia clínica pediátrica</h1>
          <p>Profesional: {nombreDoctor}</p>
        </div>
      </header>

      <ul className="nav nav-tabs mb-4">
        <li className="nav-item"><button type="button" className={`nav-link ${activeTab === 'identificacion' ? 'active fw-bold' : ''}`} onClick={() => setActiveTab('identificacion')}>1. Datos de identificación</button></li>
        <li className="nav-item"><button type="button" className={`nav-link ${activeTab === 'filiacion' ? 'active fw-bold' : ''}`} onClick={() => setActiveTab('filiacion')}>2. Filiación y contacto</button></li>
      </ul>

      <div className="card shadow-sm border-0">
        <div className="card-body p-4">
          {activeTab === 'identificacion' && (
            <div className="row g-3">
              <div className="col-12"><h6 className="text-muted border-bottom pb-2">Datos personales del paciente</h6></div>
              <div className="col-md-4">
                <label className="form-label fw-bold small text-primary">Tipo de identificación</label>
                <select className="form-select" value={tipoIdentificacion} onChange={e => { setTipoIdentificacion(e.target.value as 'CEDULA' | 'EXTRANJERO'); setCedula(''); }}>
                  <option value="CEDULA">Cédula ecuatoriana</option>
                  <option value="EXTRANJERO">Pasaporte o identificación extranjera</option>
                </select>
              </div>
              <div className="col-md-8">
                <label className="form-label fw-bold small text-primary">{tipoIdentificacion === 'CEDULA' ? 'Número de cédula' : 'Número de identificación'}</label>
                <input type="text" maxLength={20} className={`form-control ${errores.cedula ? 'is-invalid' : ''}`} value={cedula} onChange={e => { if (tipoIdentificacion === 'EXTRANJERO' || /^\d*$/.test(e.target.value)) setCedula(e.target.value); }} placeholder={tipoIdentificacion === 'CEDULA' ? 'Ingrese los 10 dígitos' : 'Ingrese número de identificación'} />
                {errores.cedula && <div className="invalid-feedback">{errores.cedula}</div>}
              </div>
              <div className="col-md-3"><label className="form-label fw-bold small">Primer nombre <span className="text-danger">*</span></label><input className={`form-control ${errores.primerNombre ? 'is-invalid' : ''}`} value={primerNombre} onChange={e => { if (/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]*$/.test(e.target.value)) setPrimerNombre(e.target.value); }} /></div>
              <div className="col-md-3"><label className="form-label fw-bold small">Segundo nombre</label><input className="form-control" value={segundoNombre} onChange={e => { if (/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]*$/.test(e.target.value)) setSegundoNombre(e.target.value); }} placeholder="(Opcional)" /></div>
              <div className="col-md-3"><label className="form-label fw-bold small">Primer apellido <span className="text-danger">*</span></label><input className={`form-control ${errores.primerApellido ? 'is-invalid' : ''}`} value={primerApellido} onChange={e => { if (/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]*$/.test(e.target.value)) setPrimerApellido(e.target.value); }} /></div>
              <div className="col-md-3"><label className="form-label fw-bold small">Segundo apellido</label><input className="form-control" value={segundoApellido} onChange={e => { if (/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]*$/.test(e.target.value)) setSegundoApellido(e.target.value); }} placeholder="(Opcional)" /></div>
              <div className="col-md-4"><label className="form-label fw-bold small">Fecha de creación</label><input type="date" className={`form-control ${errores.fechaCreacion ? 'is-invalid' : ''}`} value={fechaCreacion} onChange={e => setFechaCreacion(e.target.value)} /></div>
              <div className="col-md-4"><label className="form-label fw-bold small">Fecha de nacimiento</label><input type="date" className={`form-control ${errores.fechaNacimiento ? 'is-invalid' : ''}`} value={fechaNacimiento} onChange={e => manejarFechaNacimiento(e.target.value)} /></div>
              <div className="col-md-4"><label className="form-label fw-bold small">Edad</label><input className={`form-control ${mensajeEdad ? 'is-invalid' : 'bg-light'}`} disabled value={mensajeEdad ? mensajeEdad : (edad ? `${edad.años} años, ${edad.meses} meses` : 'Seleccione fecha…')} style={{ fontSize: mensajeEdad ? '0.8rem' : '1rem' }} /></div>
              {(!edad || edad.años < 25) && (
                <div className="col-md-4"><label className="form-label fw-bold small">Año escolar</label><select className="form-select" value={anioEscolar} onChange={e => setAnioEscolar(e.target.value)}><option value="">Seleccione…</option><option value="Inicial 1">Inicial 1</option><option value="Inicial 2">Inicial 2</option><option value="1ro Básica">1ro Básica</option><option value="2do Básica">2do Básica</option><option value="3ro Básica">3ro Básica</option><option value="4to Básica">4to Básica</option><option value="5to Básica">5to Básica</option><option value="6to Básica">6to Básica</option><option value="7mo Básica">7mo Básica</option><option value="8vo Básica">8vo Básica</option><option value="9no Básica">9no Básica</option><option value="10mo Básica">10mo Básica</option><option value="1ro Bachillerato">1ro Bachillerato</option><option value="2do Bachillerato">2do Bachillerato</option><option value="3ro Bachillerato">3ro Bachillerato</option><option value="Universidad">Universidad</option><option value="No aplica">No aplica</option></select></div>
              )}
              <div className="col-md-4"><label className="form-label fw-bold small">Sexo</label><select className="form-select" value={sexo} onChange={e => setSexo(e.target.value)}><option value="">Seleccione…</option>{sexos.map(s => <option key={s.codigo} value={s.nombre}>{s.nombre}</option>)}</select></div>
              <div className="col-md-4"><label className="form-label fw-bold small">Tipo de sangre</label><select className="form-select" value={tipoSangre} onChange={e => setTipoSangre(e.target.value)}><option value="">Seleccione…</option>{tiposSangreList.length > 0 ? tiposSangreList.map(t => <option key={t.codigo} value={t.nombre}>{t.nombre}</option>) : <><option value="A+">A+</option><option value="A-">A-</option><option value="B+">B+</option><option value="B-">B-</option><option value="AB+">AB+</option><option value="AB-">AB-</option><option value="O+">O+</option><option value="O-">O-</option></>}</select></div>
              <div className="col-md-4"><label className="form-label fw-bold small">Grupo étnico</label><select className="form-select" value={grupoEtnico} onChange={e => setGrupoEtnico(e.target.value)}><option value="">Seleccione…</option>{etnias.length > 0 ? etnias.map(e => <option key={e.codigo} value={e.nombre}>{e.nombre}</option>) : <><option value="Mestizo">Mestizo</option><option value="Blanco">Blanco</option><option value="Indígena">Indígena</option><option value="Afroecuatoriano">Afroecuatoriano</option></>}</select></div>
              <div className="col-12 mt-4"><h6 className="text-muted border-bottom pb-2">Ubicación geográfica del paciente</h6></div>
              <div className="col-md-4"><label className="form-label fw-bold small">Provincia</label><select className="form-select" value={provincia} onChange={e => { setProvincia(e.target.value); setCanton(''); setParroquia('') }}><option value="">Seleccione…</option>{provincias.map(p => <option key={p.codigo} value={p.nombre}>{p.nombre}</option>)}</select></div>
              <div className="col-md-4"><label className="form-label fw-bold small">Cantón</label><select className="form-select" value={canton} onChange={e => { setCanton(e.target.value); setParroquia('') }} disabled={!provincia}><option value="">Seleccione…</option>{cantonesList.filter(c => c.parentId?.toString() === provincias.find(p => p.nombre === provincia)?.codigo).map(c => <option key={c.codigo} value={c.nombre}>{c.nombre}</option>)}</select></div>
              <div className="col-md-4"><label className="form-label fw-bold small">Parroquia</label><select className="form-select" value={parroquia} onChange={e => setParroquia(e.target.value)} disabled={!canton}><option value="">Seleccione…</option>{parroquiasList.filter(p => String(p.parentId) === String(cantonesList.find(c => c.nombre === canton && String(c.parentId) === String(provincias.find(pr => pr.nombre === provincia)?.codigo))?.codigo)).map(p => <option key={p.codigo} value={p.nombre}>{p.nombre}</option>)}</select></div>
            </div>
          )}
          {activeTab === 'filiacion' && (
            <div className="row g-3">

              <div className="col-12"><h6 className="text-muted border-bottom pb-2">Datos del responsable o tutor</h6></div>
              <div className="col-md-3"><label className="form-label fw-bold small">Primer nombre <span className="text-danger">*</span></label><input className={`form-control ${errores.primerNombreRes ? 'is-invalid' : ''}`} value={primerNombreRes} onChange={e => { if (/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]*$/.test(e.target.value)) setPrimerNombreRes(e.target.value); }} placeholder="Ej: Maria" /></div>
              <div className="col-md-3"><label className="form-label fw-bold small">Segundo nombre</label><input className="form-control" value={segundoNombreRes} onChange={e => { if (/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]*$/.test(e.target.value)) setSegundoNombreRes(e.target.value); }} placeholder="(Opcional)" /></div>
              <div className="col-md-3"><label className="form-label fw-bold small">Primer apellido <span className="text-danger">*</span></label><input className={`form-control ${errores.primerApellidoRes ? 'is-invalid' : ''}`} value={primerApellidoRes} onChange={e => { if (/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]*$/.test(e.target.value)) setPrimerApellidoRes(e.target.value); }} placeholder="Ej: Lopez" /></div>
              <div className="col-md-3"><label className="form-label fw-bold small">Segundo apellido</label><input className="form-control" value={segundoApellidoRes} onChange={e => { if (/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]*$/.test(e.target.value)) setSegundoApellidoRes(e.target.value); }} placeholder="(Opcional)" /></div>
              <div className="col-md-4"><label className="form-label fw-bold small">Parentesco con el paciente <span className="text-danger">*</span></label><select className={`form-select ${errores.parentesco ? 'is-invalid' : ''}`} value={parentesco} onChange={e => setParentesco(e.target.value)}><option value="">Seleccione…</option>{parentescosList.map(p => <option key={p.codigo} value={p.nombre}>{p.nombre}</option>)}</select></div>
              <div className="col-md-4"><label className="form-label fw-bold small">Teléfono celular <span className="text-danger">*</span></label><input type="text" maxLength={10} className={`form-control ${errores.telefonoContacto ? 'is-invalid' : ''}`} value={telefonoContacto} onChange={e => { if (/^\d*$/.test(e.target.value)) setTelefonoContacto(e.target.value); }} placeholder="09XXXXXXXX" /><div className="form-text small">Máximo 10 dígitos.</div></div>
              <div className="col-md-4"><label className="form-label fw-bold small">Nivel educativo</label><select className="form-select" value={nivelEducativoResponsable} onChange={e => setNivelEducativoResponsable(e.target.value)}><option value="">Seleccione…</option>{nivelesEducativosList.map(n => <option key={n.codigo} value={n.nombre}>{n.nombre}</option>)}</select></div>
              <div className="col-12 mt-3"><h6 className="text-muted border-bottom pb-2">Ubicación del Responsable</h6></div>
              <div className="col-md-4"><label className="form-label fw-bold small">Provincia</label><select className="form-select" value={provinciaRes} onChange={e => { setProvinciaRes(e.target.value); setCantonRes(''); setParroquiaRes('') }}><option value="">Seleccione…</option>{provincias.map(p => <option key={p.codigo} value={p.nombre}>{p.nombre}</option>)}</select></div>
              <div className="col-md-4"><label className="form-label fw-bold small">Cantón</label><select className="form-select" value={cantonRes} onChange={e => { setCantonRes(e.target.value); setParroquiaRes('') }} disabled={!provinciaRes}><option value="">Seleccione…</option>{cantonesList.filter(c => c.parentId?.toString() === provincias.find(p => p.nombre === provinciaRes)?.codigo).map(c => <option key={c.codigo} value={c.nombre}>{c.nombre}</option>)}</select></div>
              <div className="col-md-4"><label className="form-label fw-bold small">Parroquia</label><select className="form-select" value={parroquiaRes} onChange={e => setParroquiaRes(e.target.value)} disabled={!cantonRes}><option value="">Seleccione…</option>{parroquiasList.filter(p => String(p.parentId) === String(cantonesList.find(c => c.nombre === cantonRes && String(c.parentId) === String(provincias.find(pr => pr.nombre === provinciaRes)?.codigo))?.codigo)).map(p => <option key={p.codigo} value={p.nombre}>{p.nombre}</option>)}</select></div>
              <div className="col-12"><label className="form-label fw-bold small">Dirección domiciliaria (calle y número)</label><textarea className="form-control" rows={2} value={domicilioActual} onChange={e => setDomicilioActual(e.target.value)} placeholder="Ej: Calle Larga y Benigno Malo…"></textarea></div>
            </div>
          )}
        </div>
        <div className="card-footer bg-white text-end py-3">
          {/* MODIFICACIÓN 2: Cambio de btn-success a btn-primary */}
          <button className="btn btn-primary px-4 fw-bold" onClick={handleGuardarPaciente}><i className="bi bi-save" aria-hidden="true"></i> Guardar paciente</button>
        </div>
      </div>
    </>
  );
}
