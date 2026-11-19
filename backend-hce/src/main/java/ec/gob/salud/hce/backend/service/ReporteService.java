package ec.gob.salud.hce.backend.service;

import net.sf.jasperreports.engine.JRException;
import net.sf.jasperreports.engine.JasperCompileManager;
import net.sf.jasperreports.engine.JasperExportManager;
import net.sf.jasperreports.engine.JasperFillManager;
import net.sf.jasperreports.engine.JasperPrint;
import net.sf.jasperreports.engine.JasperReport;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import javax.sql.DataSource;
import java.io.IOException;
import java.io.InputStream;
import java.sql.Connection;
import java.util.HashMap;
import java.util.Map;

@Service
public class ReporteService {

    @Autowired
    private DataSource dataSource;

    // Compilar un .jrxml es costoso: se hace una vez y se reutiliza en cada reporte.
    private volatile JasperReport reporteMaestro;
    private volatile JasperReport subreporteConsultas;

    private JasperReport compilar(String ruta) throws JRException, IOException {
        try (InputStream entrada = new ClassPathResource(ruta).getInputStream()) {
            return JasperCompileManager.compileReport(entrada);
        }
    }

    private synchronized void compilarSiHaceFalta() throws JRException, IOException {
        if (subreporteConsultas == null) {
            subreporteConsultas = compilar("reports/detalles_consultas.jrxml");
        }
        if (reporteMaestro == null) {
            reporteMaestro = compilar("reports/historia_clinica.jrxml");
        }
    }

    /**
     * Genera el PDF de la Historia Clínica con el reporte maestro y su subreporte.
     */
    public byte[] generarHistoriaClinicaPdf(Integer idPaciente) throws Exception {
        if (reporteMaestro == null || subreporteConsultas == null) {
            compilarSiHaceFalta();
        }

        Map<String, Object> parameters = new HashMap<>();
        // 'id_paciente' es el parámetro que usa la consulta SQL del reporte.
        parameters.put("id_paciente", idPaciente);
        // El maestro recibe el subreporte ya compilado en "SUBREPORT_OBJECT".
        parameters.put("SUBREPORT_OBJECT", subreporteConsultas);

        try (Connection connection = dataSource.getConnection()) {
            JasperPrint jasperPrint = JasperFillManager.fillReport(reporteMaestro, parameters, connection);
            return JasperExportManager.exportReportToPdf(jasperPrint);
        }
    }
}
