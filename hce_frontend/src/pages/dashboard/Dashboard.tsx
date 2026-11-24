import { useEffect, useState } from 'react';
import { Search, UserPlus } from 'lucide-react';

import { db } from '../../db/db';
import type { Paciente } from '../../models/Paciente';
import { fechaHoy, fechaISO } from '../../utils/fecha.utils';

export default function Dashboard() {
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [stats, setStats] = useState({
    totalPacientes: 0,
    consultasHoy: 0,
    alertasClinicas: 0
  });

  useEffect(() => {
    // 1. Cargar datos del usuario
    const storedUser = localStorage.getItem('usuarioLogueado');
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      const nombreCompleto = userData.nombres && userData.apellidos 
        ? `${userData.nombres} ${userData.apellidos}` 
        : (userData.nombre || "Usuario");
      
      setNombreUsuario(nombreCompleto);
    }

    // 2. Cargar métricas dinámicas desde IndexedDB
    const cargarMetricas = async () => {
      try {
        const todosPacientes = await db.pacientes.toArray();
        const hoy = fechaISO(fechaHoy());

        let countConsultasHoy = 0;
        let countAlertas = 0;

        todosPacientes.forEach((p: Paciente) => {
          // Contar consultas de hoy
          if (p.historiaClinica && Array.isArray(p.historiaClinica)) {
            const hoyConsultas = p.historiaClinica.filter(c => fechaISO(c.fecha) === hoy);
            countConsultasHoy += hoyConsultas.length;
          }

          // Contar alertas (alergias o condiciones críticas)
          // Asumimos que si tiene alergias.tiene === true, es una alerta
          if (p.antecedentes?.personales?.alergias?.tiene) {
            countAlertas++;
          }
        });

        setStats({
          totalPacientes: todosPacientes.length,
          consultasHoy: countConsultasHoy,
          alertasClinicas: countAlertas
        });
      } catch (error) {
        console.error("Error al cargar métricas del dashboard:", error);
      }
    };

    cargarMetricas();
  }, []);

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Panel de control</h1>
          <p>Resumen general de la gestión clínica{nombreUsuario ? `, ${nombreUsuario}` : ''}.</p>
        </div>
        <div className="page-header-actions">
          <a href="/pacientes/consulta" className="btn btn-light"><Search size={18} aria-hidden="true" /> Buscar paciente</a>
          <a href="/pacientes/registro" className="btn btn-primary"><UserPlus size={18} aria-hidden="true" /> Nuevo paciente</a>
        </div>
      </header>

      <section className="stat-row" aria-label="Cifras de este equipo">
        <div className="stat">
          <span className="stat-figure">{stats.totalPacientes}</span>
          <span className="stat-label">Pacientes registrados</span>
          <span className="stat-note">en total</span>
        </div>
        <div className="stat">
          <span className="stat-figure">{stats.consultasHoy}</span>
          <span className="stat-label">Consultas realizadas</span>
          <span className="stat-note">hoy</span>
        </div>
        <div className={`stat ${stats.alertasClinicas > 0 ? 'stat--alerta' : ''}`}>
          <span className="stat-figure">{stats.alertasClinicas}</span>
          <span className="stat-label">Pacientes con alergias</span>
          <span className="stat-note">requieren atención</span>
        </div>
      </section>
    </div>
  );
}
