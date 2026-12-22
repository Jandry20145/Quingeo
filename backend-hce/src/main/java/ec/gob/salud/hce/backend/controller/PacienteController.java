package ec.gob.salud.hce.backend.controller;

import ec.gob.salud.hce.backend.dto.PacienteRequestDTO;
import ec.gob.salud.hce.backend.dto.PacienteResponseDTO;
import ec.gob.salud.hce.backend.entity.Paciente;
import ec.gob.salud.hce.backend.repository.PacienteRepository;
import ec.gob.salud.hce.backend.service.PacienteService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/pacientes")
@RequiredArgsConstructor
public class PacienteController {

    private final PacienteService pacienteService;
    private final PacienteRepository pacienteRepository;

    // --- 1. CREAR PACIENTE ---
    @PostMapping
    public ResponseEntity<PacienteResponseDTO> crear(@Valid @RequestBody PacienteRequestDTO request) {
        Paciente pacienteGuardado = pacienteService.crearPaciente(request);
        PacienteResponseDTO response = mapToDTO(pacienteGuardado);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    // --- 2. OBTENER POR CÉDULA O POR ID ---
    // La cédula es única en la base, así que no hay registros que fusionar.
    @GetMapping("/{valor}")
    public ResponseEntity<PacienteResponseDTO> obtenerPaciente(@PathVariable String valor) {
        List<Paciente> porCedula = pacienteRepository.findByCedula(valor);
        if (!porCedula.isEmpty()) {
            return ResponseEntity.ok(mapToDTO(porCedula.get(0)));
        }

        try {
            return pacienteRepository.findById(Integer.parseInt(valor))
                    .map(this::mapToDTO)
                    .map(ResponseEntity::ok)
                    .orElse(ResponseEntity.notFound().build());
        } catch (NumberFormatException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // --- 3. LISTAR TODOS ---
    @GetMapping
    public ResponseEntity<List<PacienteResponseDTO>> listar() {
        List<PacienteResponseDTO> lista = pacienteService.listarTodos()
                .stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(lista);
    }

    // --- 4. BUSCAR POR CRITERIO ---
    @GetMapping("/buscar")
    public ResponseEntity<List<PacienteResponseDTO>> buscar(@RequestParam("q") String criterio) {
        List<PacienteResponseDTO> lista = pacienteService.buscarPorCriterio(criterio)
                .stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(lista);
    }
    
    // ==========================================
    // MAPPER ENTIDAD -> DTO
    // ==========================================
    private PacienteResponseDTO mapToDTO(Paciente entity) {
        if (entity == null) return null;

        PacienteResponseDTO dto = new PacienteResponseDTO();
        
        dto.setIdPaciente(entity.getIdPaciente());
        dto.setCedula(entity.getCedula());
        dto.setTipoIdentificacion(entity.getTipoIdentificacion());
        dto.setPrimerNombre(entity.getPrimerNombre());
        dto.setSegundoNombre(entity.getSegundoNombre());
        dto.setApellidoPaterno(entity.getApellidoPaterno());
        dto.setApellidoMaterno(entity.getApellidoMaterno());
        dto.setFechaNacimiento(entity.getFechaNacimiento());
        dto.setSexo(entity.getSexo());
        dto.setTipoSangre(entity.getTipoSangre());

        dto.setNombreCompleto(entity.getNombreCompleto());
        dto.setEdad(entity.getEdad());
        dto.setTipoPaciente(entity.getTipoPaciente());

        dto.setIdGrupoEtnico(entity.getIdGrupoEtnico());
        dto.setIdParroquia(entity.getIdParroquia());
        dto.setIdPrqCanton(entity.getIdPrqCanton());
        dto.setIdPrqCntProvincia(entity.getIdPrqCntProvincia());
        
        dto.setUsuario(entity.getUsuario());
        dto.setUuidOffline(entity.getUuidOffline());
        dto.setSyncStatus(entity.getSyncStatus());
        dto.setLastModified(entity.getLastModified());
        dto.setOrigin(entity.getOrigin());
        dto.setIdPersonal(entity.getIdPersonal());
        
        dto.setTutor(null); 

        return dto;
    }
}