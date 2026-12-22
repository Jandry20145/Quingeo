import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import Login from '../pages/auth/Login';
import MainLayout from '../components/layout/MainLayout';
import { esAdmin } from '../services/authSession';
import { obtenerPacientes } from '../services/dbPacienteService';
import { lazy, useState, useEffect } from 'react';
import type { Paciente } from '../models/Paciente';

// Cada pantalla se descarga al abrirla: la primera carga es más ligera.
const Dashboard = lazy(() => import('../pages/dashboard/Dashboard'));
const RegistroPaciente = lazy(() => import('../pages/pacientes/RegistroPaciente'));
const ConsultaPacientes = lazy(() => import('../pages/pacientes/ConsultaPacientes'));
const ActualizarPaciente = lazy(() => import('../pages/pacientes/ActualizarPaciente'));
const HistorialConsultas = lazy(() => import('../pages/historial/historialConsultasCorre'));
const HistorialIndex = lazy(() => import('../pages/historial/HistorialIndex'));
const VerHistorialCompleto = lazy(() => import('../pages/historial/VerHistorialCompleto'));
const HistorialUsuarios = lazy(() => import('../pages/dashboard/HistorialUsuarios'));
const AdminUsuarios = lazy(() => import('../pages/admin/AdminUsuarios'));
const CambiarPassword = lazy(() => import('../pages/cuenta/CambiarPassword'));
const ReporteCompletoHCE = lazy(() => import('../pages/historial/components/ReporteCompletoHCE').then(m => ({ default: m.ReporteCompletoHCE })));

// Wrapper para cargar paciente por cédula para el reporte
const ReporteHCEWrapper = () => {
  const { cedula } = useParams();
  const [paciente, setPaciente] = useState<Paciente | null>(null);

  useEffect(() => {
    const cargar = async () => {
      const lista = await obtenerPacientes();
      const encontrado = lista.find(p => (p.cedula && String(p.cedula) === String(cedula)) || p.uuidOffline === cedula);
      setPaciente(encontrado ?? null);
    };
    cargar();
  }, [cedula]);

  return <ReporteCompletoHCE paciente={paciente} />;
};

// El servidor ya rechaza estas rutas a quien no es administrador; esto evita mostrar
// una pantalla que solo daría errores.
const SoloAdmin = ({ children }: { children: React.ReactElement }) =>
  esAdmin() ? children : <Navigate to="/dashboard" replace />;

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route element={<MainLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/pacientes/registro" element={<RegistroPaciente />} />
          <Route path="/pacientes/consulta" element={<ConsultaPacientes />} />
          <Route path="/pacientes/actualizar/:uuid" element={<ActualizarPaciente />} />

          {/* Gestión de Historial */}
          <Route path="/historial/:cedula" element={<HistorialConsultas />} />
          {/* Gestión de Historial - Index (Busqueda) y Detalle */}
          <Route path="/historial-clinico" element={<HistorialIndex />} />
          <Route path="/historial-completo/:cedula" element={<VerHistorialCompleto />} />

          {/* Vista previa del reporte HCE (solo lectura) */}
          <Route path="/reporte-hce/:cedula" element={<ReporteHCEWrapper />} />

          <Route path="/historial-usuarios" element={<HistorialUsuarios />} />
          <Route path="/admin/usuarios" element={<SoloAdmin><AdminUsuarios /></SoloAdmin>} />
          <Route path="/cuenta/password" element={<CambiarPassword />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
