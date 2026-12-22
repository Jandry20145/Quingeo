import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Search, UserPlus } from 'lucide-react';
import { db } from '../../db/db';
import { getUsuarioActual } from '../../services/authSession';
import { idRutaPaciente } from '../../services/dbPacienteService';
import { cuando, resumenPanel, type FilaPanel } from '../../utils/panel.utils';

const FILAS = 5;

function Lista({ titulo, filas, vacio, ruta, detalle, momento }: {
  titulo: string;
  filas: FilaPanel[];
  vacio: string;
  ruta: (f: FilaPanel) => string;
  detalle: (f: FilaPanel) => ReactNode;
  momento: (f: FilaPanel) => ReactNode;
}) {
  return (
    <section className="panel-lista">
      <h2>{titulo}</h2>
      {filas.length === 0 ? <p className="panel-vacio">{vacio}</p> : (
        <ul>
          {filas.slice(0, FILAS).map(f => (
            <li key={`${f.paciente.uuidOffline}-${f.consulta.id}`}>
              <Link className="panel-fila" to={ruta(f)}>
                <span className="iniciales" aria-hidden="true">{f.paciente.nombres.charAt(0)}{f.paciente.apellidos.charAt(0)}</span>
                <span><strong>{f.paciente.nombres} {f.paciente.apellidos}</strong><small>{detalle(f)}</small></span>
                {momento(f)}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function FechaControl({ fecha, hoy }: { fecha: string; hoy: string }) {
  const texto = cuando(fecha, hoy);
  return fecha < hoy
    ? <span className="panel-cuando panel-cuando--atrasado">Atrasado, {texto.toLowerCase()}</span>
    : <span className="panel-cuando">{texto}</span>;
}

export default function Dashboard() {
  // Se actualiza solo cuando termina una descarga o se guarda una consulta.
  const resumen = useLiveQuery(async () => resumenPanel(await db.pacientes.toArray()));
  const nombre = getUsuarioActual()?.nombres?.split(' ')[0];

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>{nombre ? `Hola, ${nombre}` : 'Panel'}</h1>
          <p>Resumen de los pacientes guardados en este equipo.</p>
        </div>
        <div className="page-header-actions">
          <Link to="/pacientes/consulta" className="btn btn-light"><Search size={18} aria-hidden="true" /> Buscar paciente</Link>
          <Link to="/pacientes/registro" className="btn btn-primary"><UserPlus size={18} aria-hidden="true" /> Registrar paciente</Link>
        </div>
      </header>

      <section className="stat-row" aria-label="Resumen" aria-busy={!resumen}>
        <div className="stat">
          <span className="stat-figure">{resumen?.totalPacientes ?? '–'}</span>
          <span className="stat-label">Pacientes</span>
        </div>
        <div className="stat">
          <span className="stat-figure">{resumen?.consultasHoy ?? '–'}</span>
          <span className="stat-label">Consultas de hoy</span>
        </div>
        <div className="stat">
          <span className="stat-figure">{resumen?.conAlergias ?? '–'}</span>
          <span className="stat-label">Con alergias</span>
        </div>
      </section>

      {resumen && (
        <div className="panel-listas">
          <Lista
            titulo="Próximos controles"
            filas={resumen.controles}
            vacio="Nadie tiene un control pendiente. Aparecen aquí al anotar la próxima cita en una consulta."
            ruta={f => `/historial-completo/${idRutaPaciente(f.paciente)}`}
            detalle={f => f.consulta.diagnostico?.principal?.descripcion || f.consulta.motivo}
            momento={f => <FechaControl fecha={f.fecha} hoy={resumen.hoy} />}
          />
          <Lista
            titulo="Últimas consultas"
            filas={resumen.recientes}
            vacio="Todavía no hay consultas en este equipo."
            ruta={f => `/historial-completo/${idRutaPaciente(f.paciente)}`}
            detalle={f => f.consulta.motivo || 'Consulta general'}
            momento={f => <span className="panel-cuando">{f.fecha === resumen.hoy ? `Hoy, ${f.consulta.hora}` : cuando(f.fecha, resumen.hoy)}</span>}
          />
        </div>
      )}
    </div>
  );
}
