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
        <div>
          <h1>Historia clínica electrónica</h1>
          <p>Pacientes y consultas en este equipo, con o sin conexión. Lo que registre se sincroniza al volver la red.</p>
        </div>
        <span className="acceso-pie">Sistema HCE</span>
      </section>

      <div className="acceso-form">
        <form onSubmit={handleLogin} noValidate>
          <h2>Iniciar sesión</h2>
          <p className="text-muted mb-4">Use su usuario del sistema.</p>
          <div className="mb-3">
            <label htmlFor="login-usuario" className="form-label">Usuario</label>
            <input id="login-usuario" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
              className="form-control" placeholder="Ej: jandry" value={usuario} onChange={(e) => setUsuario(e.target.value)} autoFocus />
          </div>
          <div className="mb-4">
            <label htmlFor="login-password" className="form-label">Contraseña</label>
            <input id="login-password" name="password" autoComplete="current-password"
              className="form-control" type="password" placeholder="***" value={password} onChange={(e) => setPassword(e.target.value)} />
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
