import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, CloudUpload, TriangleAlert } from 'lucide-react';
import { Marca } from '../../components/Marca';
import { DEMO, ROLES_DEMO } from '../../config/demo';
import { getUsuarioActual, iniciarSesion } from '../../services/authSession';
import { syncService } from '../../services/syncService';
import './Login.css';

export default function Login() {
  const navigate = useNavigate();
  const [parametros] = useSearchParams();
  const [sesionPrevia] = useState(() => getUsuarioActual() !== null);
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [paso, setPaso] = useState('');
  const automatico = useRef(false);
  const cargando = paso !== '';

  const entrar = useCallback(async (nombre: string, clave: string) => {
    setError('');
    setPaso('Comprobando sus datos…');
    try {
      await iniciarSesion(nombre, clave);
      setPaso('Preparando los pacientes…');
      // Si la descarga falla, syncDown avisa y se puede trabajar con lo guardado en el equipo.
      await syncService.syncDown();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'No se pudo iniciar la sesión.');
      setPaso('');
    }
  }, [navigate]);

  // Enlace directo para compartir la demostración: /?rol=medico entra sin pulsar nada.
  const rolDirecto = DEMO ? ROLES_DEMO.find(r => r.id === parametros.get('rol'))?.id : undefined;
  useEffect(() => {
    if (!rolDirecto || sesionPrevia || automatico.current) return;
    automatico.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- entrada única al abrir el enlace
    entrar(rolDirecto, '');
  }, [rolDirecto, sesionPrevia, entrar]);

  if (sesionPrevia) return <Navigate to="/dashboard" replace />;

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!usuario.trim() || !password) {
      setError('Escriba su usuario y su contraseña.');
      return;
    }
    entrar(usuario.trim(), password);
  };

  return (
    <main className="acceso">
      <div className="acceso-form">
        <Marca />
        <div className="acceso-cuerpo">
          <h1>Historia clínica pediátrica, con o sin internet</h1>
          {DEMO ? (
            <>
              <p>Pruebe SoftPediaCare con pacientes ficticios. No necesita una cuenta.</p>
              <div className="acceso-roles">
                {ROLES_DEMO.map((rol, i) => (
                  <button key={rol.id} type="button" className={`btn ${i === 0 ? 'btn-primary' : 'btn-light'}`} disabled={cargando} onClick={() => entrar(rol.id, '')}>
                    <span>{rol.etiqueta}<small>{rol.detalle}</small></span>
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <form onSubmit={enviar} noValidate>
              <p>Entre con el usuario que le dio el administrador.</p>
              <div className="mb-3">
                <label htmlFor="login-usuario" className="form-label">Usuario</label>
                <input id="login-usuario" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
                  className="form-control" value={usuario} onChange={e => setUsuario(e.target.value)} autoFocus />
              </div>
              <div className="mb-4">
                <label htmlFor="login-password" className="form-label">Contraseña</label>
                <input id="login-password" name="password" type="password" autoComplete="current-password"
                  className="form-control" value={password} onChange={e => setPassword(e.target.value)} />
              </div>
              <button className="btn btn-primary w-100" type="submit" disabled={cargando}>Entrar</button>
            </form>
          )}
          {error && <div className="alert alert-danger py-2 small mt-3 mb-0" role="alert">{error}</div>}
          <p className="acceso-paso" role="status">{paso}</p>
        </div>
        <p className="acceso-pie">{DEMO ? 'Lo que escriba se queda en este navegador y se borra al cerrar la sesión.' : 'Para entrar se necesita conexión. Después puede trabajar sin ella.'}</p>
      </div>

      {/* Muestra de una ficha: enseña qué guarda la aplicación antes de entrar */}
      <aside className="acceso-muestra" aria-hidden="true">
        <div className="muestra-ficha">
          <div className="muestra-cabeza">
            <span className="iniciales">ET</span>
            <div><strong>Emilia Torres Vega</strong><small>4 años, 2 meses</small></div>
          </div>
          <div className="muestra-alergia"><TriangleAlert size={16} /> Alergia a la penicilina</div>
          <dl>
            <div><dt>Peso</dt><dd>16,2 kg</dd></div>
            <div><dt>Talla</dt><dd>103 cm</dd></div>
            <div><dt>Temperatura</dt><dd>38,2 °C</dd></div>
          </dl>
          <div className="muestra-consulta"><small>Consulta de hoy</small>Fiebre y congestión nasal</div>
          <div className="muestra-estado"><CloudUpload size={16} /> Guardado aquí. Se enviará al volver la conexión.</div>
        </div>
      </aside>
    </main>
  );
}
