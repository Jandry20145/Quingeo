import { Navigate, Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import { getUsuarioActual } from "../../services/authSession";

export default function MainLayout() {
  if (!getUsuarioActual()) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
