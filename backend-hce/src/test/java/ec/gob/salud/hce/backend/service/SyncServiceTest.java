package ec.gob.salud.hce.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import ec.gob.salud.hce.backend.dto.ConsultaDTO;
import ec.gob.salud.hce.backend.dto.IdMappingDTO;
import ec.gob.salud.hce.backend.dto.PacienteRequestDTO;
import ec.gob.salud.hce.backend.dto.SyncDownResponseDTO;
import ec.gob.salud.hce.backend.dto.SyncUpRequestDTO;
import ec.gob.salud.hce.backend.entity.Paciente;
import ec.gob.salud.hce.backend.repository.ConsultaRepository;
import ec.gob.salud.hce.backend.repository.PacienteRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class SyncServiceTest {

    private static final String UUID_A = "aaaaaaaa-0000-0000-0000-000000000001";
    private static final String UUID_B = "bbbbbbbb-0000-0000-0000-000000000002";

    @Autowired
    private SyncService syncService;

    @Autowired
    private PacienteService pacienteService;

    @Autowired
    private PacienteRepository pacienteRepository;

    @Autowired
    private ConsultaRepository consultaRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @AfterEach
    void limpiarSesion() {
        SecurityContextHolder.clearContext();
    }

    @SuppressWarnings("unchecked")
    private SyncUpRequestDTO subida(String entidad, Object dto) {
        SyncUpRequestDTO request = new SyncUpRequestDTO();
        request.setType("CREATE");
        request.setEntity(entidad);
        request.setData(objectMapper.convertValue(dto, Map.class));
        return request;
    }

    private PacienteRequestDTO pacienteOffline(String cedula, String uuid) {
        PacienteRequestDTO dto = PacienteServiceTest.pacienteDto(cedula);
        dto.setUuidOffline(uuid);
        return dto;
    }

    @Test
    void subirPacienteNuevoDevuelveElMapeoDeUuidAId() {
        List<IdMappingDTO> mapeos = syncService.procesarSubida(
                subida("paciente", pacienteOffline(PacienteServiceTest.CEDULA_VALIDA, UUID_A)));

        Paciente guardado = pacienteRepository.findByCedula(PacienteServiceTest.CEDULA_VALIDA).get(0);
        assertThat(mapeos).hasSize(1);
        assertThat(mapeos.get(0).getUuidOffline()).isEqualTo(UUID_A);
        assertThat(mapeos.get(0).getNewId()).isEqualTo(guardado.getIdPaciente());
        assertThat(mapeos.get(0).getEntityType()).isEqualTo("paciente");
    }

    @Test
    void reenviarElMismoPacienteNoLoDuplica() {
        SyncUpRequestDTO request = subida("paciente", pacienteOffline(PacienteServiceTest.CEDULA_VALIDA, UUID_A));

        List<IdMappingDTO> primera = syncService.procesarSubida(request);
        List<IdMappingDTO> segunda = syncService.procesarSubida(request);

        assertThat(pacienteRepository.findByCedula(PacienteServiceTest.CEDULA_VALIDA)).hasSize(1);
        assertThat(segunda.get(0).getNewId()).isEqualTo(primera.get(0).getNewId());
    }

    @Test
    void subirConsultaLaGuardaParaElPaciente() {
        Paciente paciente = pacienteService.crearPaciente(
                PacienteServiceTest.pacienteDto(PacienteServiceTest.CEDULA_VALIDA));
        ConsultaServiceTest.iniciarSesionComo("medico_real");

        syncService.procesarSubida(subida("consulta", ConsultaServiceTest.consultaDto(paciente.getIdPaciente())));

        assertThat(consultaRepository.findByPaciente_IdPaciente(paciente.getIdPaciente())).hasSize(1);
    }

    @Test
    void laDescargaIncluyePacientesConsultasYCatalogosFijos() {
        Paciente paciente = pacienteService.crearPaciente(
                PacienteServiceTest.pacienteDto(PacienteServiceTest.CEDULA_VALIDA));
        ConsultaServiceTest.iniciarSesionComo("medico_real");
        syncService.procesarSubida(subida("consulta", ConsultaServiceTest.consultaDto(paciente.getIdPaciente())));

        SyncDownResponseDTO descarga = syncService.obtenerDatosParaDescargaInicial();

        assertThat(descarga.getPacientes())
                .anyMatch(p -> PacienteServiceTest.CEDULA_VALIDA.equals(p.getCedula()));
        assertThat(descarga.getConsultas())
                .extracting(ConsultaDTO::getIdPaciente)
                .contains(paciente.getIdPaciente());
        assertThat(descarga.getCatalogos())
                .extracting(c -> c.getTipo())
                .contains("sexo", "tipoSangre", "parentesco", "nivelEducativo");
    }

    @Test
    void dosPacientesSinCedulaSonPacientesDistintos() {
        List<IdMappingDTO> primero = syncService.procesarSubida(subida("paciente", pacienteOffline("", UUID_A)));
        List<IdMappingDTO> segundo = syncService.procesarSubida(subida("paciente", pacienteOffline("", UUID_B)));

        assertThat(segundo.get(0).getNewId()).isNotEqualTo(primero.get(0).getNewId());
    }

    @Test
    void reenviarUnPacienteSinCedulaNoLoDuplica() {
        SyncUpRequestDTO request = subida("paciente", pacienteOffline("", UUID_A));
        long antes = pacienteRepository.count();

        List<IdMappingDTO> primera = syncService.procesarSubida(request);
        List<IdMappingDTO> segunda = syncService.procesarSubida(request);

        assertThat(pacienteRepository.count()).isEqualTo(antes + 1);
        assertThat(segunda.get(0).getNewId()).isEqualTo(primera.get(0).getNewId());
    }

    @Test
    void laCedulaVaciaSeGuardaComoNula() {
        List<IdMappingDTO> mapeos = syncService.procesarSubida(subida("paciente", pacienteOffline("   ", UUID_A)));

        Paciente guardado = pacienteRepository.findById(mapeos.get(0).getNewId()).orElseThrow();
        assertThat(guardado.getCedula()).isNull();
    }

    @Test
    void laDescargaIncluyeALosPacientesSinCedula() {
        syncService.procesarSubida(subida("paciente", pacienteOffline("", UUID_A)));

        SyncDownResponseDTO descarga = syncService.obtenerDatosParaDescargaInicial();

        assertThat(descarga.getPacientes()).anyMatch(p -> UUID_A.equals(p.getUuidOffline()));
    }

    @Test
    void reenviarLaMismaConsultaNoLaDuplica() {
        Paciente paciente = pacienteService.crearPaciente(
                PacienteServiceTest.pacienteDto(PacienteServiceTest.CEDULA_VALIDA));
        ConsultaServiceTest.iniciarSesionComo("medico_real");
        ConsultaDTO consulta = ConsultaServiceTest.consultaDto(paciente.getIdPaciente());
        // Cliente antiguo: el identificador local solo viaja dentro del respaldo JSON.
        consulta.setJsonCompleto(Map.of("id", UUID_B));
        SyncUpRequestDTO request = subida("consulta", consulta);

        syncService.procesarSubida(request);
        syncService.procesarSubida(request);

        assertThat(consultaRepository.findByPaciente_IdPaciente(paciente.getIdPaciente())).hasSize(1);
    }

    @Test
    void actualizarUnaConsultaCambiaLaExistente() {
        Paciente paciente = pacienteService.crearPaciente(
                PacienteServiceTest.pacienteDto(PacienteServiceTest.CEDULA_VALIDA));
        ConsultaServiceTest.iniciarSesionComo("medico_real");
        ConsultaDTO consulta = ConsultaServiceTest.consultaDto(paciente.getIdPaciente());
        consulta.setUuidOffline(UUID_A);
        syncService.procesarSubida(subida("consulta", consulta));

        consulta.setMotivo("Motivo corregido");
        SyncUpRequestDTO edicion = subida("consulta", consulta);
        edicion.setType("UPDATE");
        List<IdMappingDTO> mapeos = syncService.procesarSubida(edicion);

        List<ec.gob.salud.hce.backend.entity.Consulta> guardadas =
                consultaRepository.findByPaciente_IdPaciente(paciente.getIdPaciente());
        assertThat(guardadas).hasSize(1);
        assertThat(guardadas.get(0).getMotivoConsulta()).isEqualTo("Motivo corregido");
        assertThat(mapeos.get(0).getUuidOffline()).isEqualTo(UUID_A);
        assertThat(mapeos.get(0).getEntityType()).isEqualTo("consulta");
    }

    @Test
    void unaConsultaPuedeIndicarAlPacientePorSuUuid() {
        syncService.procesarSubida(subida("paciente", pacienteOffline("", UUID_A)));
        ConsultaServiceTest.iniciarSesionComo("medico_real");
        ConsultaDTO consulta = ConsultaServiceTest.consultaDto(null);
        consulta.setUuidPaciente(UUID_A);

        syncService.procesarSubida(subida("consulta", consulta));

        Paciente paciente = pacienteRepository.findByUuidOffline(UUID_A).orElseThrow();
        assertThat(consultaRepository.findByPaciente_IdPaciente(paciente.getIdPaciente())).hasSize(1);
    }

    @Test
    void actualizarUnPacienteCambiaSusDatosSinDuplicarlo() {
        syncService.procesarSubida(
                subida("paciente", pacienteOffline(PacienteServiceTest.CEDULA_VALIDA, UUID_A)));
        PacienteRequestDTO editado = pacienteOffline(PacienteServiceTest.CEDULA_VALIDA, UUID_A);
        editado.setPrimerNombre("Mariana");
        editado.setTipoSangre("A+");
        SyncUpRequestDTO edicion = subida("paciente", editado);
        edicion.setType("UPDATE");

        syncService.procesarSubida(edicion);

        List<Paciente> guardados = pacienteRepository.findByCedula(PacienteServiceTest.CEDULA_VALIDA);
        assertThat(guardados).hasSize(1);
        assertThat(guardados.get(0).getPrimerNombre()).isEqualTo("Mariana");
        assertThat(guardados.get(0).getTipoSangre()).isEqualTo("A+");
    }

    @Test
    void unaOperacionDesconocidaSeRechaza() {
        SyncUpRequestDTO request = subida("paciente", pacienteOffline("", UUID_A));
        request.setType("DELETE");

        org.assertj.core.api.Assertions.assertThatThrownBy(() -> syncService.procesarSubida(request))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void laDescargaIncrementalSoloTraeLoModificadoDesdeLaFecha() {
        syncService.procesarSubida(
                subida("paciente", pacienteOffline(PacienteServiceTest.CEDULA_VALIDA, UUID_A)));

        SyncDownResponseDTO reciente = syncService.obtenerDatosParaDescarga(
                java.time.LocalDateTime.now().minusMinutes(5));
        SyncDownResponseDTO futura = syncService.obtenerDatosParaDescarga(
                java.time.LocalDateTime.now().plusMinutes(5));

        assertThat(reciente.isIncremental()).isTrue();
        assertThat(reciente.getServerTime()).isNotBlank();
        assertThat(reciente.getCatalogos()).isNull();
        assertThat(reciente.getPacientes()).anyMatch(p -> UUID_A.equals(p.getUuidOffline()));
        assertThat(futura.getPacientes()).noneMatch(p -> UUID_A.equals(p.getUuidOffline()));
    }
}
