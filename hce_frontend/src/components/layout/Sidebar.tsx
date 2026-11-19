import { NavLink, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { LayoutDashboard, History, UserPlus, Search, FileText, Menu, X, Users, RefreshCw, KeyRound, LogOut, CircleCheck, CloudUpload, CircleAlert, WifiOff, LoaderCircle } from "lucide-react";
import { syncService, type SyncStatus } from "../../services/syncService";
import { cerrarSesion, esAdmin, getUsuarioActual, nombreVisible } from "../../services/authSession";
import "./Sidebar.css";

function textoEstado(estado: SyncStatus | null): string {
  if (!estado) return "Comprobando…";
  if (estado.syncing) return "Sincronizando…";
  if (estado.failedChanges > 0) return `${estado.failedChanges} cambio(s) rechazado(s)`;
  if (estado.pendingChanges > 0) return `${estado.pendingChanges} cambio(s) por subir`;
  if (!estado.online) return "Sin conexión";
  return "Todo sincronizado";
}

// Un ícono con significado acompaña al texto del estado (nunca un punto de color suelto).
function IconoEstado({ estado }: { estado: SyncStatus | null }) {
  if (!estado || estado.syncing) return <LoaderCircle size={16} aria-hidden="true" />;
  if (estado.failedChanges > 0) return <CircleAlert size={16} aria-hidden="true" />;
  if (estado.pendingChanges > 0) return <CloudUpload size={16} aria-hidden="true" />;
  if (!estado.online) return <WifiOff size={16} aria-hidden="true" />;
  return <CircleCheck size={16} aria-hidden="true" />;
}

function claseEstado(estado: SyncStatus | null): string {
  if (!estado || estado.syncing) return "sync-neutral";
  if (estado.failedChanges > 0) return "sync-error";
  if (estado.pendingChanges > 0 || !estado.online) return "sync-pendiente";
  return "sync-ok";
}

export default function Sidebar() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [estado, setEstado] = useState<SyncStatus | null>(null);
  const [saliendo, setSaliendo] = useState(false);
  const usuario = getUsuarioActual();

  useEffect(() => {
    let activo = true;
    const actualizar = () => syncService.getStatus().then(s => { if (activo) setEstado(s); }).catch(() => undefined);

    const desuscribir = syncService.subscribe(s => { if (activo) setEstado(s); });
    // Los cambios hechos sin conexión no pasan por el servicio de sincronización:
    // se refresca el contador cada cierto tiempo y al cambiar la conectividad.
    const intervalo = window.setInterval(actualizar, 15000);
    window.addEventListener("online", actualizar);
    window.addEventListener("offline", actualizar);
    actualizar();

    return () => {
      activo = false;
      desuscribir();
      window.clearInterval(intervalo);
      window.removeEventListener("online", actualizar);
      window.removeEventListener("offline", actualizar);
    };
  }, []);

  const salir = async () => {
    setSaliendo(true);
    const { cambiosConservados } = await cerrarSesion(() => syncService.syncUp());
    if (cambiosConservados > 0) {
      window.alert(
        `Quedan ${cambiosConservados} cambio(s) sin subir al servidor. ` +
        "Se conservan en este equipo y se enviarán la próxima vez que inicie sesión con conexión."
      );
    }
    navigate("/");
  };

  return (
    <>
      {/* BARRA SUPERIOR EN TELÉFONO Y TABLETA */}
      <div className="topbar-movil">
        <button type="button" className="menu-toggle" onClick={() => setOpen(true)} aria-label="Abrir menú">
          <Menu size={22} />
        </button>
        <NavLink to="/dashboard" className="wordmark" aria-label="HCE Pediátrica, ir al panel">HCE Pediátrica</NavLink>
      </div>

      {/* OVERLAY */}
      {open && <div className="sidebar-overlay" onClick={() => setOpen(false)} />}

      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-header">
          <div>
            <NavLink to="/dashboard" className="wordmark" aria-label="HCE Pediátrica, ir al panel">HCE Pediátrica</NavLink>
            <span className="sidebar-lugar">Historia clínica electrónica</span>
          </div>
          <button type="button" className="close-btn" onClick={() => setOpen(false)} aria-label="Cerrar menú">
            <X size={20} />
          </button>
        </div>

        <nav>
          <NavLink to="/dashboard" className="nav-item" onClick={() => setOpen(false)}>
            <LayoutDashboard size={18} /> Panel
          </NavLink>

          <NavLink to="/pacientes/consulta" className="nav-item" onClick={() => setOpen(false)}>
            <Search size={18} /> Pacientes
          </NavLink>

          <NavLink to="/pacientes/registro" className="nav-item" onClick={() => setOpen(false)}>
            <UserPlus size={18} /> Registrar paciente
          </NavLink>

          <NavLink to="/historial-clinico" className="nav-item" onClick={() => setOpen(false)}>
            <FileText size={18} /> Historial clínico
          </NavLink>

          <NavLink to="/historial-usuarios" className="nav-item" onClick={() => setOpen(false)}>
            <History size={18} /> Actividad
          </NavLink>

          {esAdmin() && (
            <NavLink to="/admin/usuarios" className="nav-item" onClick={() => setOpen(false)}>
              <Users size={18} /> Usuarios
            </NavLink>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className={`sync-estado ${claseEstado(estado)}`} role="status">
            <IconoEstado estado={estado} />
            {textoEstado(estado)}
          </div>
          <button
            type="button"
            className="sidebar-accion"
            onClick={() => syncService.sync()}
            disabled={!estado?.online || estado?.syncing}
          >
            <RefreshCw size={16} /> Sincronizar ahora
          </button>

          <div className="sidebar-usuario">
            <div className="sidebar-usuario-nombre">{nombreVisible(usuario)}</div>
            <div className="sidebar-usuario-cargo">{usuario?.cargo || "Médico"}</div>
          </div>
          <NavLink to="/cuenta/password" className="sidebar-accion" onClick={() => setOpen(false)}>
            <KeyRound size={16} /> Cambiar contraseña
          </NavLink>
          <button type="button" className="sidebar-accion sidebar-salir" onClick={salir} disabled={saliendo}>
            <LogOut size={16} /> {saliendo ? "Cerrando…" : "Cerrar sesión"}
          </button>
        </div>
      </aside>
    </>
  );
}
