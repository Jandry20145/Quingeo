package ec.gob.salud.hce.backend.service;

import ec.gob.salud.hce.backend.dto.ConsultaDTO;
import ec.gob.salud.hce.backend.dto.PacienteRequestDTO;
import ec.gob.salud.hce.backend.entity.Paciente;
import ec.gob.salud.hce.backend.repository.ConsultaRepository;
import ec.gob.salud.hce.backend.repository.HistoriaClinicaRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class ConsultaServiceTest {

    @Autowired
    private ConsultaService consultaService;

    @Autowired
    private PacienteService pacienteService;

    @Autowired
    private ConsultaRepository consultaRepository;

    @Autowired
    private HistoriaClinicaRepository historiaRepository;

    @AfterEach
    void limpiarSesion() {
        SecurityContextHolder.clearContext();
    }

    static void iniciarSesionComo(String username) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(username, null, List.of()));
    }

    private Paciente pacienteDeEdad(int meses) {
        PacienteRequestDTO dto = PacienteServiceTest.pacienteDto(PacienteServiceTest.CEDULA_VALIDA);
        dto.setFechaNacimiento(LocalDate.now().minusMonths(meses));
        return pacienteService.crearPaciente(dto);
    }

    static ConsultaDTO consultaDto(Integer idPaciente) {
        ConsultaDTO dto = new ConsultaDTO();
        dto.setIdPaciente(idPaciente);
        dto.setFecha(LocalDate.now());
        dto.setHora(LocalTime.of(10, 30));
        dto.setMotivo("Control");
        dto.setEnfermedadActual("Sin novedad");
        dto.setPeso(15.2);
        dto.setTalla(98.0);
        dto.setDiagnosticoTexto("Z00 - Control de niño sano");
        dto.setTipoDiagnostico("DEFINITIVO");
        return dto;
    }

    @Test
    void registraElMedicoAutenticadoYNoElQueEnviaElCliente() {
        Paciente paciente = pacienteDeEdad(48);
        iniciarSesionComo("medico_real");
        ConsultaDTO dto = consultaDto(paciente.getIdPaciente());
        dto.setUsuario("otro_medico");

        ConsultaDTO guardada = consultaService.guardarConsultaCompleta(dto);

        assertThat(guardada.getUsuario()).isEqualTo("medico_real");
        assertThat(consultaRepository.findById(guardada.getIdConsulta()).orElseThrow().getUsuarioMedico())
                .isEqualTo("medico_real");
    }

    @Test
    void sinSesionNoSeGuardaLaConsulta() {
        Paciente paciente = pacienteDeEdad(48);
        long antes = consultaRepository.count();

        assertThatThrownBy(() -> consultaService.guardarConsultaCompleta(consultaDto(paciente.getIdPaciente())))
                .isInstanceOf(AccessDeniedException.class);

        assertThat(consultaRepository.count()).isEqualTo(antes);
    }

    @Test
    void pacienteInexistenteProduceError() {
        iniciarSesionComo("medico_real");

        assertThatThrownBy(() -> consultaService.guardarConsultaCompleta(consultaDto(999_999)))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("Paciente no encontrado");
    }

    @Test
    void dosConsultasDelMismoPacienteCompartenUnaSolaHistoriaClinica() {
        Paciente paciente = pacienteDeEdad(48);
        iniciarSesionComo("medico_real");
        long historiasAntes = historiaRepository.count();

        consultaService.guardarConsultaCompleta(consultaDto(paciente.getIdPaciente()));
        consultaService.guardarConsultaCompleta(consultaDto(paciente.getIdPaciente()));

        assertThat(historiaRepository.count()).isEqualTo(historiasAntes + 1);
        assertThat(consultaService.listarPorPaciente(paciente.getIdPaciente())).hasSize(2);
    }

    @Test
    void conservaElPerimetroCefalicoEntre24Y36Meses() {
        Paciente paciente = pacienteDeEdad(30);
        iniciarSesionComo("medico_real");
        ConsultaDTO dto = consultaDto(paciente.getIdPaciente());
        dto.setPerimetroCefalico(48.5);

        consultaService.guardarConsultaCompleta(dto);

        assertThat(dto.getPerimetroCefalico()).isEqualTo(48.5);
    }

    @Test
    void descartaElPerimetroCefalicoFueraDelRangoDeEdad() {
        Paciente paciente = pacienteDeEdad(60);
        iniciarSesionComo("medico_real");
        ConsultaDTO dto = consultaDto(paciente.getIdPaciente());
        dto.setPerimetroCefalico(50.0);

        consultaService.guardarConsultaCompleta(dto);

        assertThat(dto.getPerimetroCefalico()).isNull();
    }

    @Test
    void guardaElDetalleCompletoComoJsonValido() {
        Paciente paciente = pacienteDeEdad(48);
        iniciarSesionComo("medico_real");
        ConsultaDTO dto = consultaDto(paciente.getIdPaciente());
        dto.setJsonCompleto(Map.of("id", "consulta-local-1", "motivo", "Control"));

        ConsultaDTO guardada = consultaService.guardarConsultaCompleta(dto);

        String json = consultaRepository.findById(guardada.getIdConsulta()).orElseThrow().getDatosCompletosJson();
        assertThat(json).contains("\"id\":\"consulta-local-1\"");
    }
}
