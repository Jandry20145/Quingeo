package ec.gob.salud.hce.backend.service;

import ec.gob.salud.hce.backend.dto.SyncDownResponseDTO;
import ec.gob.salud.hce.backend.mapper.PacienteMapper;
import ec.gob.salud.hce.backend.mapper.AntecedenteFamiliarMapper;
import ec.gob.salud.hce.backend.repository.PacienteRepository;
import ec.gob.salud.hce.backend.repository.AntecedenteFamiliarRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.List;

@Service
public class SyncService {

    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(SyncService.class);


    private record CantonCatalogEntry(Long id, Long provinciaId, String nombre, long parroquias) {
    }

    @Autowired
    private PacienteRepository pacienteRepository;

    @Autowired
    private AntecedenteFamiliarRepository antecedenteFamiliarRepository;

    @Autowired
    private ec.gob.salud.hce.backend.repository.ProvinciaRepository provinciaRepository;

    @Autowired
    private ec.gob.salud.hce.backend.repository.CantonRepository cantonRepository;

    @Autowired
    private ec.gob.salud.hce.backend.repository.ParroquiaRepository parroquiaRepository;

    @Autowired
    private ec.gob.salud.hce.backend.repository.GrupoEtnicoRepository grupoEtnicoRepository;

    @Autowired
    private ec.gob.salud.hce.backend.repository.EnfermedadRepository enfermedadRepository;

    @Autowired
    private PacienteMapper pacienteMapper;

    @Autowired
    private AntecedenteFamiliarMapper anteMapper;

    @Autowired
    private ec.gob.salud.hce.backend.repository.ConsultaRepository consultaRepository;

    @Autowired
    private ec.gob.salud.hce.backend.mapper.PlanTerapeuticoMapper planMapper;

    @Autowired
    private ec.gob.salud.hce.backend.mapper.EstudioLaboratorioMapper estudioMapper;

    @Autowired
    private PacienteService pacienteService;

    @Autowired
    private ConsultaService consultaService;

    @Autowired
    private com.fasterxml.jackson.databind.ObjectMapper objectMapper;

    @Autowired
    private jakarta.validation.Validator validator;

    /** Aplica las mismas validaciones que @Valid en los controladores. */
    private <T> void validar(T dto) {
        java.util.Set<jakarta.validation.ConstraintViolation<T>> errores = validator.validate(dto);
        if (!errores.isEmpty()) {
            throw new IllegalArgumentException(errores.stream()
                    .map(jakarta.validation.ConstraintViolation::getMessage)
                    .sorted()
                    .collect(Collectors.joining("; ")));
        }
    }

    @Transactional(readOnly = true)
    public SyncDownResponseDTO obtenerDatosParaDescargaInicial() {
        return obtenerDatosParaDescarga(null);
    }

    /**
     * Datos para el navegador. Con "desde" nulo devuelve todo (primera descarga); con una
     * fecha devuelve solo los pacientes y consultas modificados desde entonces, sin catálogos.
     */
    @Transactional(readOnly = true)
    public SyncDownResponseDTO obtenerDatosParaDescarga(java.time.LocalDateTime desde) {
        // Se toma antes de consultar: lo que cambie durante la lectura entra en la siguiente descarga.
        java.time.LocalDateTime horaServidor = java.time.LocalDateTime.now();
        boolean incremental = desde != null;
        log.debug("DEBUG: Iniciando obtenerDatosParaDescargaInicial");
        try {
            SyncDownResponseDTO response = new SyncDownResponseDTO();
            response.setServerTime(horaServidor.toString());
            response.setIncremental(incremental);

            // Cargar pacientes con sus tutores. La base garantiza una fila por paciente,
            // así que se envían todos, incluidos los que no tienen cédula.
            response.setPacientes((incremental
                    ? pacienteRepository.findModificadosDesde(desde)
                    : pacienteRepository.findAllWithTutores()).stream()
                    .map(pacienteMapper::toDTO)
                    .collect(java.util.stream.Collectors.toList()));
            log.debug("DEBUG: Pacientes cargados: "
                    + (response.getPacientes() != null ? response.getPacientes().size() : 0));

            // Cargar Antecedentes
            log.debug("DEBUG: Cargando Antecedentes...");
            response.setAntecedentesFamiliares(antecedenteFamiliarRepository.findAll().stream()
                    .map(anteMapper::toDTO)
                    .collect(Collectors.toList()));
            log.debug("DEBUG: Antecedentes cargados: "
                    + (response.getAntecedentesFamiliares() != null ? response.getAntecedentesFamiliares().size() : 0));

            // Cargar Consultas completas (con planes y estudios)
            log.debug("DEBUG: Cargando Consultas...");
            try {
                List<ec.gob.salud.hce.backend.entity.Consulta> consultas = incremental
                        ? consultaRepository.findModificadasDesde(desde)
                        : consultaRepository.findAllWithDetails();
                log.debug("DEBUG: Consultas encontradas en DB: " + (consultas != null ? consultas.size() : 0));

                if (consultas != null) {
                    List<ec.gob.salud.hce.backend.dto.ConsultaDTO> consultasDTO = consultas.stream()
                            .map(c -> {
                                try {
                                    ec.gob.salud.hce.backend.dto.ConsultaDTO dto = ec.gob.salud.hce.backend.mapper.ConsultaMapper
                                            .toDto(c, planMapper, estudioMapper);
                                    if (c.getDatosCompletosJson() != null && !c.getDatosCompletosJson().isBlank()) {
                                        dto.setJsonCompleto(objectMapper.readValue(c.getDatosCompletosJson(), java.util.Map.class));
                                    }
                                    return dto;
                                } catch (Exception e) {
                                    log.error(
                                            "ERROR mapeando consulta ID " + c.getIdConsulta() + ": " + e.getMessage());
                                    return null;
                                }
                            })
                            .filter(java.util.Objects::nonNull)
                            .collect(Collectors.toList());
                    response.setConsultas(consultasDTO);
                    log.debug("DEBUG: Consultas mapeadas: " + consultasDTO.size());
                }
            } catch (Exception e) {
                log.error("ERROR CRÍTICO recuperando consultas (Continuando con Pacientes): " + e.getMessage());
                // Continuar sin consultas
                response.setConsultas(new java.util.ArrayList<>());
            }

            // Los catálogos casi no cambian: solo viajan en la descarga completa.
            if (incremental) {
                return response;
            }

            // CARGAR CATÁLOGOS
            log.debug("DEBUG: Cargando Catálogos...");
            List<ec.gob.salud.hce.backend.dto.CatalogoDTO> catalogos = new java.util.ArrayList<>();
            List<ec.gob.salud.hce.backend.entity.Canton> cantones = cantonRepository.findAll();
            List<ec.gob.salud.hce.backend.entity.Parroquia> parroquias = parroquiaRepository.findAll();
            Map<Long, Long> parroquiasPorCanton = parroquias.stream().collect(Collectors.groupingBy(
                    p -> p.getCanton().getId(),
                    Collectors.counting()));
            Map<String, CantonCatalogEntry> cantonesCanonicos = new LinkedHashMap<>();
            Map<Long, Long> canonicosPorCantonId = new HashMap<>();
            
            // Provincias
            provinciaRepository.findAll().forEach(p -> {
                catalogos.add(new ec.gob.salud.hce.backend.dto.CatalogoDTO("provincia", p.getId().toString(), p.getNombre(), null));
            });

            // Cantones: deduplicar por provincia + nombre, prefiriendo el que sí tenga parroquias.
            cantones.forEach(c -> {
                String key = c.getProvincia().getId() + ":" + normalizeCatalogName(c.getNombre());
                CantonCatalogEntry candidato = new CantonCatalogEntry(
                        c.getId(),
                        c.getProvincia().getId(),
                        c.getNombre(),
                        parroquiasPorCanton.getOrDefault(c.getId(), 0L));

                CantonCatalogEntry actual = cantonesCanonicos.get(key);
                if (actual == null || isBetterCatalogCandidate(candidato, actual)) {
                    cantonesCanonicos.put(key, candidato);
                }
            });

            cantones.forEach(c -> {
                String key = c.getProvincia().getId() + ":" + normalizeCatalogName(c.getNombre());
                canonicosPorCantonId.put(c.getId(), cantonesCanonicos.get(key).id());
            });

            cantonesCanonicos.values().stream()
                    .sorted(Comparator.comparing(CantonCatalogEntry::provinciaId)
                            .thenComparing(CantonCatalogEntry::nombre))
                    .forEach(c -> catalogos.add(new ec.gob.salud.hce.backend.dto.CatalogoDTO(
                            "canton",
                            c.id().toString(),
                            c.nombre(),
                            c.provinciaId())));

            // Parroquias: re-mapear al cantón canónico y deduplicar por nombre.
            Map<String, ec.gob.salud.hce.backend.entity.Parroquia> parroquiasCanonicas = new LinkedHashMap<>();
            parroquias.forEach(p -> {
                Long cantonCanonicoId = canonicosPorCantonId.getOrDefault(p.getCanton().getId(), p.getCanton().getId());
                String key = cantonCanonicoId + ":" + normalizeCatalogName(p.getNombre());
                ec.gob.salud.hce.backend.entity.Parroquia actual = parroquiasCanonicas.get(key);
                if (actual == null || p.getId() < actual.getId()) {
                    parroquiasCanonicas.put(key, p);
                }
            });

            parroquiasCanonicas.values().stream()
                    .sorted(Comparator.comparing((ec.gob.salud.hce.backend.entity.Parroquia p) -> canonicosPorCantonId
                            .getOrDefault(p.getCanton().getId(), p.getCanton().getId()))
                            .thenComparing(ec.gob.salud.hce.backend.entity.Parroquia::getNombre))
                    .forEach(p -> catalogos.add(new ec.gob.salud.hce.backend.dto.CatalogoDTO(
                            "parroquia",
                            p.getId().toString(),
                            p.getNombre(),
                            canonicosPorCantonId.getOrDefault(p.getCanton().getId(), p.getCanton().getId()))));

            // Etnia
            grupoEtnicoRepository.findAll().forEach(e -> {
                catalogos.add(new ec.gob.salud.hce.backend.dto.CatalogoDTO("etnia", e.getIdGrupoEtnico().toString(), e.getDescripcion(), null));
            });

            enfermedadRepository.findAll().forEach(e -> {
                catalogos.add(new ec.gob.salud.hce.backend.dto.CatalogoDTO("enfermedad", e.getCodigo(), e.getNombre(), null));
            });
            
            // Catálogos estáticos
            String[] sexos = {"Masculino", "Femenino"};
            for(String s : sexos) catalogos.add(new ec.gob.salud.hce.backend.dto.CatalogoDTO("sexo", s, s, null));
            
            String[] tiposSangre = {"O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"};
            for(String t : tiposSangre) catalogos.add(new ec.gob.salud.hce.backend.dto.CatalogoDTO("tipoSangre", t, t, null));
            
            String[] parentescos = {"Madre", "Padre", "Abuelo/a", "Tío/a", "Hermano/a", "Otro/Tutor"};
            for(String p : parentescos) catalogos.add(new ec.gob.salud.hce.backend.dto.CatalogoDTO("parentesco", p, p, null));
            
            String[] niveles = {"Ninguno", "Primaria", "Secundaria", "Superior / Universitario", "Postgrado"};
            for(String n : niveles) catalogos.add(new ec.gob.salud.hce.backend.dto.CatalogoDTO("nivelEducativo", n, n, null));
            
            response.setCatalogos(catalogos);
            log.debug("DEBUG: Catálogos cargados: " + catalogos.size());

            return response;
        } catch (Exception e) {
            log.error("CRITICAL ERROR in obtenerDatosParaDescargaInicial: " + e.getMessage());
            throw e;
        }
    }

    @Transactional
    public List<ec.gob.salud.hce.backend.dto.IdMappingDTO> procesarSubida(
            ec.gob.salud.hce.backend.dto.SyncUpRequestDTO request) {
        List<ec.gob.salud.hce.backend.dto.IdMappingDTO> mappings = new java.util.ArrayList<>();
        try {
            boolean crear = "CREATE".equalsIgnoreCase(request.getType());
            boolean actualizar = "UPDATE".equalsIgnoreCase(request.getType());

            if ("paciente".equalsIgnoreCase(request.getEntity()) && (crear || actualizar)) {
                ec.gob.salud.hce.backend.dto.PacienteRequestDTO dto = objectMapper.convertValue(request.getData(),
                        ec.gob.salud.hce.backend.dto.PacienteRequestDTO.class);
                validar(dto);

                // Identificar al paciente: primero por su UUID offline (reenvío del mismo
                // registro) y, si no, por cédula cuando la tiene. Un paciente sin cédula
                // nunca se confunde con otro.
                String cedula = PacienteService.normalizarCedula(dto.getCedula());
                dto.setCedula(cedula);
                ec.gob.salud.hce.backend.entity.Paciente existente = null;
                if (dto.getUuidOffline() != null && !dto.getUuidOffline().isBlank()) {
                    existente = pacienteRepository.findByUuidOffline(dto.getUuidOffline()).orElse(null);
                }
                if (existente == null && cedula != null) {
                    existente = pacienteRepository.findByCedula(cedula).stream().findFirst().orElse(null);
                }

                ec.gob.salud.hce.backend.entity.Paciente resultado;
                if (existente == null) {
                    // Nuevo (o una edición de un paciente que el servidor aún no conocía).
                    resultado = pacienteService.crearPaciente(dto);
                } else if (actualizar) {
                    resultado = pacienteService.actualizarPaciente(existente, dto);
                } else {
                    // CREATE reenviado: ya existe, no se toca.
                    resultado = existente;
                }

                String uuidCliente = dto.getUuidOffline() != null ? dto.getUuidOffline() : resultado.getUuidOffline();
                mappings.add(new ec.gob.salud.hce.backend.dto.IdMappingDTO(
                        uuidCliente, resultado.getIdPaciente(), "paciente"));

            } else if ("consulta".equalsIgnoreCase(request.getEntity()) && (crear || actualizar)) {
                ec.gob.salud.hce.backend.dto.ConsultaDTO dto = objectMapper.convertValue(request.getData(),
                        ec.gob.salud.hce.backend.dto.ConsultaDTO.class);
                validar(dto);

                // Crear y actualizar comparten camino: el servicio decide por el UUID de la consulta.
                ec.gob.salud.hce.backend.dto.ConsultaDTO guardado = consultaService.guardarConsultaCompleta(dto);
                mappings.add(new ec.gob.salud.hce.backend.dto.IdMappingDTO(
                        guardado.getUuidOffline(), guardado.getIdConsulta().intValue(), "consulta"));
            } else {
                throw new IllegalArgumentException("Operación de sincronización no soportada: "
                        + request.getType() + " " + request.getEntity());
            }
            return mappings;
        } catch (IllegalArgumentException e) {
            // Datos inválidos: el cliente recibe 400 y no debe reintentar.
            throw e;
        } catch (Exception e) {
            // No se registran los datos enviados: contienen información clínica.
            log.error("Error al procesar la subida de {} {}", request.getType(), request.getEntity(), e);
            throw new RuntimeException("Error al procesar sincronización: " + e.getMessage(), e);
        }
    }

    private boolean isBetterCatalogCandidate(CantonCatalogEntry candidato, CantonCatalogEntry actual) {
        if (candidato.parroquias() != actual.parroquias()) {
            return candidato.parroquias() > actual.parroquias();
        }
        return candidato.id() < actual.id();
    }

    private String normalizeCatalogName(String value) {
        if (value == null) {
            return "";
        }

        return Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replaceAll("[^\\p{Alnum}]+", " ")
                .trim()
                .toLowerCase();
    }
}
