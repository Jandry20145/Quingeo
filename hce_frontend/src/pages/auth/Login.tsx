import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { syncService } from '../../services/syncService';
import { API_BASE_URL, clearStoredSession } from '../../services/authSession';

export default function Login() {
  const navigate = useNavigate();

  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mensajeSincronizacion, setMensajeSincronizacion] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setCargando(true);
    setMensajeSincronizacion('');
    clearStoredSession();

    try {
      // PASO 1: Autenticación Real
      setMensajeSincronizacion('Validando credenciales…');
      
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: usuario, password })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Credenciales incorrectas');
      }

      const data = await response.json();

      // Guardamos solo los datos de perfil; el JWT queda en cookie HttpOnly
      localStorage.setItem('usuarioLogueado', JSON.stringify(data));

      // PASO 2: Sincronización automática de datos
      if (navigator.onLine) {
        try {
          setMensajeSincronizacion('Descargando datos del servidor…');
          await syncService.syncDown();
          setMensajeSincronizacion('¡Datos sincronizados! Redirigiendo…');
        } catch (syncError) {
          console.warn('[Login] Error en sincronización inicial:', syncError);
          setMensajeSincronizacion('Advertencia: No se pudieron descargar los datos, pero puede trabajar offline');
          // No bloqueamos el login si falla la sincronización
        }
      } else {
        setMensajeSincronizacion('Sin conexión - Trabajará en modo offline');
      }

      // Pequeño delay para que el usuario vea el mensaje de éxito
      await new Promise(resolve => setTimeout(resolve, 500));

      navigate('/dashboard');

    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Error de conexión');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="acceso">
      <section className="acceso-marca" aria-label="HCE Pediátrica">
        <span className="wordmark">HCE Pediátrica</span>
        <div className="acceso-titular">
          <h1>Historia clínica <em>con o sin red.</em></h1>
          <p>Registre pacientes y consultas en este equipo. Lo que anote se envía al servidor en cuanto vuelve la conexión.</p>
        </div>
        <svg className="acceso-onda" viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path className="onda onda-1" d="M0 96 C 100 64 200 128 300 96 S 500 64 600 96 S 800 128 900 96 S 1100 64 1200 96 S 1400 128 1500 96 S 1700 64 1800 96 S 2000 128 2100 96 S 2300 64 2400 96" />
          <path className="onda onda-2" d="M0 112 C 150 80 300 144 450 112 S 750 80 900 112 S 1200 144 1350 112 S 1650 80 1800 112 S 2100 144 2250 112 S 2550 80 2700 112" />
          <path className="pulso" pathLength={1} d="M0 88 H 470 L 500 88 L 520 40 L 545 136 L 565 70 L 580 88 H 1200" />
        </svg>
        <dl className="acceso-datos">
          <div><dt>Sin conexión</dt><dd>Los datos viven en este equipo</dd></div>
          <div><dt>Sincroniza</dt><dd>Se envían al volver la red</dd></div>
          <div><dt>Auditoría</dt><dd>Cada acceso queda registrado</dd></div>
        </dl>
      </section>

      <div className="acceso-form">
        <form onSubmit={handleLogin} noValidate>
          <h2>Iniciar sesión</h2>
          <p className="text-muted mb-4">Use su usuario del sistema.</p>
          <div className="mb-3">
            <label htmlFor="login-usuario" className="form-label">Usuario</label>
            <input id="login-usuario" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
              className="form-control" placeholder="Su usuario" value={usuario} onChange={(e) => setUsuario(e.target.value)} autoFocus />
          </div>
          <div className="mb-4">
            <label htmlFor="login-password" className="form-label">Contraseña</label>
            <input id="login-password" name="password" autoComplete="current-password"
              className="form-control" type="password" placeholder="Su contraseña" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {error && <div className="alert alert-danger py-2 small mb-3" role="alert">{error}</div>}
          {mensajeSincronizacion && <div className="alert alert-info py-2 small mb-3" role="status">{mensajeSincronizacion}</div>}
          <button className={`btn btn-primary ${cargando ? 'is-loading' : ''}`} type="submit" disabled={cargando}>
            {cargando ? "Ingresando…" : "Ingresar"}
          </button>
        </form>
      </div>
    </div>
  );
}
