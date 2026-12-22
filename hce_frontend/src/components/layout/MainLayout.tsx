import { Suspense, useState } from "react";
import { Navigate, Outlet, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import { FranjaDemo } from "../FranjaDemo";
import { DEMO, type RolDemo } from "../../config/demo";
import { getUsuarioActual, iniciarSesion } from "../../services/authSession";

export default function MainLayout() {
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState(getUsuarioActual);

  if (!usuario || !getUsuarioActual()) {
    return <Navigate to="/" replace />;
  }

  const cambiarRol = async (rol: RolDemo) => {
    setUsuario(await iniciarSesion(rol, ''));
    navigate('/dashboard');
  };

  return (
    <div className={DEMO ? "con-franja" : undefined}>
      <a href="#contenido" className="btn btn-primary saltar">Saltar al contenido</a>
      {DEMO && <FranjaDemo rol={usuario.cargo} onCambiar={cambiarRol} />}
      <div className="app-shell">
        <Sidebar />
        <main className="app-main" id="contenido" tabIndex={-1}>
          <Suspense fallback={<div className="registro-vacio" role="status"><div className="spinner-border" aria-hidden="true"></div><p>Cargando…</p></div>}>
            <Outlet key={usuario.username} />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
