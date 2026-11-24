package ec.gob.salud.hce.backend.service;

import ec.gob.salud.hce.backend.dto.ConsultaDTO;
import ec.gob.salud.hce.backend.entity.*;
import ec.gob.salud.hce.backend.mapper.ConsultaMapper;
import ec.gob.salud.hce.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDate;
import java.time.Period;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ConsultaService {

    private final ConsultaRepository consultaRepository;
    private final PacienteRepository pacienteRepository;
    private final HistoriaClinicaRepository historiaRepository;
    private final ec.gob.salud.hce.backend.mapper.PlanTerapeuticoMapper planMapper;
    private final ec.gob.salud.hce.backend.mapper.EstudioLaboratorioMapper estudioMapper;
    private final ObjectMapper objectMapper;

    @Transactional
    public ConsultaDTO guardarConsultaCompleta(ConsultaDTO dto) {
        // El médico responsable sale de la sesión autenticada, nunca de lo que envíe el cliente.
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken) {
            throw new AccessDeniedException("Se requiere un usuario autenticado para registrar una consulta");
        }
        dto.setUsuario(auth.getName());

        Paciente paciente = resolverPaciente(dto);

        // D-3: Validar perímetro cefálico (solo para 2-3 años = 24-36 meses)
        if (dto.getPerimetroCefalico() != null) {
            int edadMeses = calcularEdadMeses(paciente.getFechaNacimiento());
            if (edadMeses < 24 || edadMeses > 36) {
                dto.setPerimetroCefalico(null); // Ignorar el valor
            }
        }

        HistoriaClinica historia = historiaRepository.findByPaciente_IdPaciente(paciente.getIdPaciente())
                .orElseGet(() -> {
                    HistoriaClinica nueva = new HistoriaClinica();
                    nueva.setPaciente(paciente);
                    nueva.setUsuario(dto.getUsuario());
                    return historiaRepository.save(nueva);
                });

        // Si la consulta ya existe (mismo identificador local) se actualiza en lugar de
        // crear otra: así un reenvío por fallo de red no la duplica.
        dto.setUuidOffline(resolverUuid(dto));
        Consulta consulta = dto.getUuidOffline() == null ? null
                : consultaRepository.findByUuidOffline(dto.getUuidOffline()).orElse(null);
        if (consulta == null) {
            consulta = ConsultaMapper.toEntity(dto, paciente, planMapper, estudioMapper);
        } else {
            ConsultaMapper.copiarDatos(dto, consulta, paciente, planMapper, estudioMapper);
            consulta.setLastModified(java.time.LocalDateTime.now());
        }
        consulta.setIdHistoriaClinica(historia.getIdHistoriaClinica().intValue());

        if (dto.getJsonCompleto() != null) {
            try {
                consulta.setDatosCompletosJson(objectMapper.writeValueAsString(dto.getJsonCompleto()));
            } catch (JacksonException e) {
                throw new RuntimeException("No se pudo serializar el detalle completo de la consulta", e);
            }
        }

        // Una consulta ya existente está gestionada por JPA: basta con sincronizar los cambios.
        // Volver a pasarla por save() (merge) rompe el borrado de su plan anterior en Hibernate 7.
        Consulta consultaGuardada;
        if (consulta.getIdConsulta() == null) {
            consultaGuardada = consultaRepository.save(consulta);
        } else {
            consultaRepository.flush();
            consultaGuardada = consulta;
        }

        return ConsultaMapper.toDto(consultaGuardada, planMapper, estudioMapper);
    }

    /** El paciente llega por id del servidor o, si el navegador aún no lo conoce, por su UUID. */
    private Paciente resolverPaciente(ConsultaDTO dto) {
        if (dto.getIdPaciente() != null) {
            return pacienteRepository.findById(dto.getIdPaciente())
                    .orElseThrow(() -> new RuntimeException("Paciente no encontrado"));
        }
        if (dto.getUuidPaciente() != null && !dto.getUuidPaciente().isBlank()) {
            return pacienteRepository.findByUuidOffline(dto.getUuidPaciente())
                    .orElseThrow(() -> new RuntimeException("Paciente no encontrado"));
        }
        throw new IllegalArgumentException("La consulta no indica a qué paciente pertenece");
    }

    /** Identificador local: el campo uuidOffline o, en clientes antiguos, el "id" del respaldo JSON. */
    private String resolverUuid(ConsultaDTO dto) {
        if (dto.getUuidOffline() != null && !dto.getUuidOffline().isBlank()) {
            return dto.getUuidOffline().trim();
        }
        Object idLocal = dto.getJsonCompleto() != null ? dto.getJsonCompleto().get("id") : null;
        if (idLocal instanceof String s && s.length() == 36) {
            return s;
        }
        return null;
    }

    @Transactional(readOnly = true)
    public List<ConsultaDTO> listarPorPaciente(Integer idPaciente) {
        return consultaRepository.findByIdPacienteWithDetails(idPaciente)
                .stream()
                .map(c -> ConsultaMapper.toDto(c, planMapper, estudioMapper))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ConsultaDTO> listarTodas() {
        return consultaRepository.findAll().stream().map(c -> {
            ConsultaDTO dto = ConsultaMapper.toDto(c);
            dto.setUsuario(c.getUsuarioMedico());
            return dto;
        }).collect(Collectors.toList());
    }

    // D-3: Calcular edad en meses
    private int calcularEdadMeses(LocalDate fechaNacimiento) {
        if (fechaNacimiento == null) return 0;
        return Period.between(fechaNacimiento, LocalDate.now()).getYears() * 12 
               + Period.between(fechaNacimiento, LocalDate.now()).getMonths();
    }
}
