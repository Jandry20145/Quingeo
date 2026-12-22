package ec.gob.salud.hce.backend.dto; // Ajusta el paquete si es necesario

import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;
import java.util.List;

@Getter
@Setter
public class PacienteRequestDTO {
    // No suele llevar ID si es para crear, pero si usas el mismo para update, déjalo
    private Integer idPaciente;

    @Size(max = 60, message = "El apellido paterno admite hasta 60 caracteres")
    private String apellidoPaterno;
    @Size(max = 60, message = "El apellido materno admite hasta 60 caracteres")
    private String apellidoMaterno;
    @Size(max = 60, message = "El primer nombre admite hasta 60 caracteres")
    private String primerNombre;
    @Size(max = 60, message = "El segundo nombre admite hasta 60 caracteres")
    private String segundoNombre;
    @Size(max = 15, message = "La identificación admite hasta 15 caracteres")
    private String cedula;
    @Size(max = 20)
    private String tipoIdentificacion; // CEDULA o EXTRANJERO
    
    @Size(max = 10)
    private String tipoSangre;
    @Size(max = 50)
    private String anioEscolar;
    @PastOrPresent(message = "La fecha de nacimiento no puede ser futura")
    private LocalDate fechaNacimiento;
    @Size(max = 20)
    private String sexo;
    
    // IDs para relacionar
    private Integer idGrupoEtnico;
    private Integer idParroquia;
    
    // Datos redundantes requeridos
    private Integer idPrqCanton;
    private Integer idPrqCntProvincia;
    
    // Auditoría manual
    private String usuario;
    @Size(max = 36)
    private String uuidOffline;
    private String origin;
    private Integer idPersonal;

    // LISTA HIJA PARA EL CASCADE (IMPORTANTE)
    // Debes tener creado AntecedenteFamiliarRequestDTO
    private List<AntecedenteFamiliarDTO> antecedentesFamiliares;
    private TutorDTO tutor; 

    public TutorDTO getTutor() { return tutor; }
    public void setTutor(TutorDTO tutor) { this.tutor = tutor; }
}