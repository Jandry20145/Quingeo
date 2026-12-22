package ec.gob.salud.hce.backend.service;

import ec.gob.salud.hce.backend.dto.ConsultaDTO;
import ec.gob.salud.hce.backend.dto.PacienteRequestDTO;
import ec.gob.salud.hce.backend.entity.Paciente;
import ec.gob.salud.hce.backend.repository.ConsultaRepository;
import ec.gob.salud.hce.backend.repository.HistoriaClinicaRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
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
    void guardaLosSignosVitalesYDejaVaciosLosQueNoSeMidieron() {
        Paciente paciente = pacienteDeEdad(30);
        iniciarSesionComo("medico_real");
        ConsultaDTO dto = consultaDto(paciente.getIdPaciente());
        dto.setPeso(12.9);
        dto.setTalla(90.0);
        dto.setTemperatura(null);
        dto.setFc(118);
        dto.setFr(null);
        dto.setSpo2(null);

        consultaService.guardarConsultaCompleta(dto);

        ConsultaDTO guardada = consultaService.listarPorPaciente(paciente.getIdPaciente()).get(0);
        assertThat(guardada.getPeso()).isEqualTo(12.9);
        assertThat(guardada.getTalla()).isEqualTo(90.0);
        assertThat(guardada.getFc()).isEqualTo(118);
        assertThat(guardada.getTemperatura()).isNull();
        assertThat(guardada.getFr()).isNull();
        assertThat(guardada.getSpo2()).isNull();
    }

    @ParameterizedTest
    @ValueSource(ints = {0, 11, 30, 36})
    void conservaElPerimetroCefalicoHastaLos3Anios(int edadMeses) {
        Paciente paciente = pacienteDeEdad(edadMeses);
        iniciarSesionComo("medico_real");
        ConsultaDTO dto = consultaDto(paciente.getIdPaciente());
        dto.setPerimetroCefalico(48.5);

        consultaService.guardarConsultaCompleta(dto);

        assertThat(dto.getPerimetroCefalico()).isEqualTo(48.5);
    }

    @Test
    void descartaElPerimetroCefalicoDespuesDeLos3Anios() {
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

    private static ec.gob.salud.hce.backend.dto.PlanTerapeuticoDTO plan(String medicamento) {
        ec.gob.salud.hce.backend.dto.PlanTerapeuticoDTO plan = new ec.gob.salud.hce.backend.dto.PlanTerapeuticoDTO();
        plan.setMedicamento(medicamento);
        plan.setIndicaciones("Cada 8 horas");
        return plan;
    }

    private static ec.gob.salud.hce.backend.dto.EstudioLaboratorioDTO estudio(String descripcion) {
        ec.gob.salud.hce.backend.dto.EstudioLaboratorioDTO estudio = new ec.gob.salud.hce.backend.dto.EstudioLaboratorioDTO();
        estudio.setTipo("Laboratorio");
        estudio.setDescripcion(descripcion);
        estudio.setFecha(LocalDate.now());
        return estudio;
    }

    @Test
    void guardaUnaConsultaConPlanTerapeuticoYEstudios() {
        Paciente paciente = pacienteDeEdad(48);
        iniciarSesionComo("medico_real");
        ConsultaDTO dto = consultaDto(paciente.getIdPaciente());
        dto.setListaPlan(List.of(plan("Paracetamol")));
        dto.setListaEstudios(List.of(estudio("Hemograma"), estudio("Uroanálisis")));

        ConsultaDTO guardada = consultaService.guardarConsultaCompleta(dto);

        assertThat(guardada.getListaPlan()).hasSize(1);
        assertThat(guardada.getListaEstudios()).hasSize(2);
        assertThat(consultaService.listarPorPaciente(paciente.getIdPaciente()).get(0).getListaEstudios()).hasSize(2);
    }

    @Test
    void reenviarUnaConsultaReemplazaSuPlanEnLugarDeAcumularlo() {
        Paciente paciente = pacienteDeEdad(48);
        iniciarSesionComo("medico_real");
        ConsultaDTO dto = consultaDto(paciente.getIdPaciente());
        dto.setUuidOffline("eeeeeeee-0000-4000-8000-000000000001");
        dto.setListaPlan(List.of(plan("Paracetamol")));
        dto.setListaEstudios(List.of(estudio("Hemograma")));
        consultaService.guardarConsultaCompleta(dto);
        consultaRepository.flush();

        dto.setListaPlan(List.of(plan("Ibuprofeno")));
        dto.setListaEstudios(List.of());
        ConsultaDTO actualizada = consultaService.guardarConsultaCompleta(dto);
        consultaRepository.flush();

        assertThat(consultaRepository.findByPaciente_IdPaciente(paciente.getIdPaciente())).hasSize(1);
        assertThat(actualizada.getListaPlan()).extracting("medicamento").containsExactly("Ibuprofeno");
        assertThat(actualizada.getListaEstudios()).isNullOrEmpty();
    }

    @Test
    void aceptaMotivoYEnfermedadActualLargos() {
        Paciente paciente = pacienteDeEdad(48);
        iniciarSesionComo("medico_real");
        ConsultaDTO dto = consultaDto(paciente.getIdPaciente());
        dto.setMotivo("Fiebre de tres días de evolución acompañada de tos seca y rechazo al alimento");
        dto.setEnfermedadActual("Detalle ".repeat(200));

        ConsultaDTO guardada = consultaService.guardarConsultaCompleta(dto);

        assertThat(guardada.getMotivo()).hasSizeGreaterThan(50);
    }
}
