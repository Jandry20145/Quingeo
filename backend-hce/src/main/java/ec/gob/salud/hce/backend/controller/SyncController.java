package ec.gob.salud.hce.backend.controller;

import ec.gob.salud.hce.backend.dto.SyncDownResponseDTO;
import ec.gob.salud.hce.backend.service.SyncService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/sync")
@RequiredArgsConstructor
public class SyncController {

    private final SyncService syncService;
    private final ec.gob.salud.hce.backend.service.AuditoriaService auditoria;

    @GetMapping("/down")
    public ResponseEntity<SyncDownResponseDTO> descargarDatos(
            @org.springframework.web.bind.annotation.RequestParam(name = "since", required = false) String since,
            jakarta.servlet.http.HttpServletRequest httpRequest) {
        java.time.LocalDateTime desde = null;
        if (since != null && !since.isBlank()) {
            try {
                // Un minuto de solape: repetir algo ya recibido es inofensivo, perderlo no.
                desde = java.time.LocalDateTime.parse(since).minusMinutes(1);
            } catch (java.time.format.DateTimeParseException e) {
                throw new IllegalArgumentException("Parámetro since inválido: " + since);
            }
        }
        SyncDownResponseDTO datos = syncService.obtenerDatosParaDescarga(desde);
        auditoria.registrar("DESCARGA_DATOS",
                (datos.isIncremental() ? "incremental" : "completa")
                        + " pacientes=" + (datos.getPacientes() == null ? 0 : datos.getPacientes().size())
                        + " consultas=" + (datos.getConsultas() == null ? 0 : datos.getConsultas().size()),
                httpRequest);
        return ResponseEntity.ok(datos);
    }

    @org.springframework.web.bind.annotation.PostMapping("/up")
    public ResponseEntity<java.util.List<ec.gob.salud.hce.backend.dto.IdMappingDTO>> subirDatos(
            @org.springframework.web.bind.annotation.RequestBody ec.gob.salud.hce.backend.dto.SyncUpRequestDTO request,
            jakarta.servlet.http.HttpServletRequest httpRequest) {
        java.util.List<ec.gob.salud.hce.backend.dto.IdMappingDTO> mapeos = syncService.procesarSubida(request);
        auditoria.registrar("SUBIDA_" + String.valueOf(request.getEntity()).toUpperCase(),
                request.getType() + mapeos.stream().findFirst().map(m -> " id=" + m.getNewId()).orElse(""),
                httpRequest);
        return ResponseEntity.ok(mapeos);
    }
}