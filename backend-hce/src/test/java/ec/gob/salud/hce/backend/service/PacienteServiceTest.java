package ec.gob.salud.hce.backend.service;

import ec.gob.salud.hce.backend.dto.PacienteRequestDTO;
import ec.gob.salud.hce.backend.dto.TutorDTO;
import ec.gob.salud.hce.backend.entity.Paciente;
import ec.gob.salud.hce.backend.repository.PacienteRepository;
import ec.gob.salud.hce.backend.repository.PacienteTutorRepository;
import ec.gob.salud.hce.backend.repository.TutorRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class PacienteServiceTest {

    static final String CEDULA_VALIDA = "1710034065";
    static final String CEDULA_INVALIDA = "1710034066";

    @Autowired
    private PacienteService pacienteService;

    @Autowired
    private PacienteRepository pacienteRepository;

    @Autowired
    private TutorRepository tutorRepository;

    @Autowired
    private PacienteTutorRepository pacienteTutorRepository;

    static PacienteRequestDTO pacienteDto(String cedula) {
        PacienteRequestDTO dto = new PacienteRequestDTO();
        dto.setCedula(cedula);
        dto.setTipoIdentificacion("CEDULA");
        dto.setPrimerNombre("Ana");
        dto.setApellidoPaterno("Prueba");
        dto.setFechaNacimiento(LocalDate.now().minusYears(4));
        dto.setSexo("Femenino");
        return dto;
    }

    @Test
    void creaPacienteConCedulaValida() {
        Paciente guardado = pacienteService.crearPaciente(pacienteDto(CEDULA_VALIDA));

        assertThat(guardado.getIdPaciente()).isNotNull();
        assertThat(pacienteRepository.findByCedula(CEDULA_VALIDA)).hasSize(1);
    }

    @Test
    void rechazaCedulaEcuatorianaConDigitoVerificadorIncorrecto() {
        assertThatThrownBy(() -> pacienteService.crearPaciente(pacienteDto(CEDULA_INVALIDA)))
                .isInstanceOf(IllegalArgumentException.class);

        assertThat(pacienteRepository.findByCedula(CEDULA_INVALIDA)).isEmpty();
    }

    @Test
    void rechazaUnaCedulaQueYaEstaRegistrada() {
        pacienteService.crearPaciente(pacienteDto(CEDULA_VALIDA));

        assertThatThrownBy(() -> pacienteService.crearPaciente(pacienteDto(CEDULA_VALIDA)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Ya existe");

        assertThat(pacienteRepository.findByCedula(CEDULA_VALIDA)).hasSize(1);
    }

    @Test
    void permiteVariosPacientesSinCedula() {
        Paciente primero = pacienteService.crearPaciente(pacienteDto(""));
        Paciente segundo = pacienteService.crearPaciente(pacienteDto(null));

        assertThat(primero.getCedula()).isNull();
        assertThat(segundo.getCedula()).isNull();
        assertThat(segundo.getIdPaciente()).isNotEqualTo(primero.getIdPaciente());
    }

    @Test
    void aceptaIdentificacionExtranjeraSinValidarDigitoVerificador() {
        PacienteRequestDTO dto = pacienteDto("AB12345678");
        dto.setTipoIdentificacion("EXTRANJERO");

        Paciente guardado = pacienteService.crearPaciente(dto);

        assertThat(guardado.getIdPaciente()).isNotNull();
    }

    @Test
    void guardaElTutorYLoRelacionaConElPaciente() {
        long tutoresAntes = tutorRepository.count();
        long relacionesAntes = pacienteTutorRepository.count();

        TutorDTO tutor = new TutorDTO();
        tutor.setPrimerNombre("Rosa");
        tutor.setPrimerApellido("Prueba");
        tutor.setParentesco("Madre");
        tutor.setTelefono("0990000000");
        PacienteRequestDTO dto = pacienteDto(CEDULA_VALIDA);
        dto.setTutor(tutor);

        pacienteService.crearPaciente(dto);

        assertThat(tutorRepository.count()).isEqualTo(tutoresAntes + 1);
        assertThat(pacienteTutorRepository.count()).isEqualTo(relacionesAntes + 1);
    }

    @Test
    void conservaElUuidOfflineEnviadoPorElCliente() {
        PacienteRequestDTO dto = pacienteDto(CEDULA_VALIDA);
        dto.setUuidOffline("11111111-2222-3333-4444-555555555555");

        Paciente guardado = pacienteService.crearPaciente(dto);

        assertThat(guardado.getUuidOffline()).isEqualTo("11111111-2222-3333-4444-555555555555");
    }
}
