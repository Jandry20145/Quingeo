package ec.gob.salud.hce.backend.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

@Data
public class ConsultaDTO {
    private Long idConsulta;
    private Integer idPaciente;

    // Identificador local de la consulta (generado en el navegador).
    @Size(max = 36)
    private String uuidOffline;
    // Alternativa a idPaciente cuando el navegador aún no conoce el id del servidor.
    private String uuidPaciente;
    
    private LocalDate fecha;
    private LocalTime hora;
    @Size(max = 500, message = "El motivo de consulta admite hasta 500 caracteres")
    private String motivo;
    private String enfermedadActual;
    
    // Vitales
    @PositiveOrZero(message = "El peso no puede ser negativo")
    private Double peso;
    @PositiveOrZero(message = "La talla no puede ser negativa")
    private Double talla;
    @PositiveOrZero(message = "La temperatura no puede ser negativa")
    private Double temperatura;
    @PositiveOrZero(message = "La frecuencia cardíaca no puede ser negativa")
    private Integer fc;
    @PositiveOrZero(message = "La frecuencia respiratoria no puede ser negativa")
    private Integer fr;
    @Min(value = 0, message = "La saturación debe estar entre 0 y 100")
    @Max(value = 100, message = "La saturación debe estar entre 0 y 100")
    private Integer spo2;
    private Double perimetroCefalico;
    
    @Size(max = 255, message = "El diagnóstico principal admite hasta 255 caracteres")
    private String diagnosticoTexto;
    @Size(max = 50)
    private String tipoDiagnostico;
    
    // JSON Completo (Backup visual)
    private Map<String, Object> jsonCompleto; 
    
    private String usuario;

    // --- NUEVO: LISTAS PARA TABLAS DETALLADAS ---
    private List<PlanTerapeuticoDTO> listaPlan;
    private List<EstudioLaboratorioDTO> listaEstudios;

    // D-5: Referencia médica
    private Boolean referenciaHospital;
    @Size(max = 500, message = "El motivo de referencia admite hasta 500 caracteres")
    private String motivoReferencia;
}