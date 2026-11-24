import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import Login from '../pages/auth/Login';
import MainLayout from '../components/layout/MainLayout';
import Dashboard from '../pages/dashboard/Dashboard';
import RegistroPaciente from '../pages/pacientes/RegistroPaciente';
import ConsultaPacientes from '../pages/pacientes/ConsultaPacientes';
import ActualizarPaciente from '../pages/pacientes/ActualizarPaciente';
import HistorialConsultas from '../pages/historial/historialConsultasCorre';
import HistorialIndex from '../pages/historial/HistorialIndex';
import VerHistorialCompleto from '../pages/historial/VerHistorialCompleto';
import HistorialUsuarios from '../pages/dashboard/HistorialUsuarios';
import AdminUsuarios from '../pages/admin/AdminUsuarios';
import CambiarPassword from '../pages/cuenta/CambiarPassword';
import { esAdmin } from '../services/authSession';
import { ReporteCompletoHCE } from '../pages/historial/components/ReporteCompletoHCE';
import { obtenerPacientes } from '../services/dbPacienteService';
import { useState, useEffect } from 'react';
import type { Paciente } from '../models/Paciente';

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
      </Routes>
    </BrowserRouter>
  );
}
