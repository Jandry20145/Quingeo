package ec.gob.salud.hce.backend.entity;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.LocalDateTime;

@Entity
@Table(name = "consultas")
@Data
public class Consulta {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_consulta")
    private Long idConsulta;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_paciente")
    @JsonBackReference
    @lombok.ToString.Exclude
    @lombok.EqualsAndHashCode.Exclude
    private Paciente paciente;

    // Relaciones con entidades hijas
    @OneToMany(mappedBy = "consulta", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @lombok.ToString.Exclude
    @lombok.EqualsAndHashCode.Exclude // evita el ciclo Consulta <-> hijos al calcular hashCode
    private java.util.Set<PlanTerapeutico> planes = new java.util.HashSet<>();

    @OneToMany(mappedBy = "consulta", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @lombok.ToString.Exclude
    @lombok.EqualsAndHashCode.Exclude // evita el ciclo Consulta <-> hijos al calcular hashCode
    private java.util.Set<EstudioLaboratorio> estudios = new java.util.HashSet<>();

    @Column(name = "id_historia_clinica")
    private Integer idHistoriaClinica;

    @Column(name = "fecha_atencion")
    private LocalDate fechaConsulta;

    @Column(name = "hora_consulta")
    private LocalTime horaConsulta;

    @Column(name = "motivo_consulta", length = 500)
    private String motivoConsulta;

    @Column(name = "enfermedad_actual", columnDefinition = "TEXT")
    private String enfermedadActual;

    private Double peso;
    private Double talla;
    private Double temperatura;

    @Column(name = "frecuencia_cardiaca")
    private Integer frecuenciaCardiaca;

    @Column(name = "frecuencia_respiratoria")
    private Integer frecuenciaRespiratoria;

    private Integer saturacion;

    @Column(name = "diagnostico_principal")
    private String diagnosticoPrincipal;

    @Column(name = "tipo_diagnostico")
    private String tipoDiagnostico;

    @Column(name = "datos_completos_json", columnDefinition = "LONGTEXT")
    private String datosCompletosJson;

    @Column(name = "usuario_medico")
    private String usuarioMedico;

    // D-5: Referencia médica
    @Column(name = "referencia_hospital")
    private Boolean referenciaHospital;

    @Column(name = "motivo_referencia", length = 500)
    private String motivoReferencia;

    @Column(name = "fecha_creacion")
    private LocalDateTime fechaCreacion;

    // Identificador generado por el navegador al crear la consulta. Permite reenviarla
    // sin duplicarla y actualizarla después.
    @Column(name = "uuid_offline", nullable = false, unique = true, length = 36)
    private String uuidOffline;

    @Column(name = "last_modified", nullable = false)
    private LocalDateTime lastModified;

    @PrePersist
    protected void onCreate() {
        this.fechaCreacion = LocalDateTime.now();
        this.lastModified = this.fechaCreacion;
        if (this.uuidOffline == null || this.uuidOffline.isBlank()) {
            this.uuidOffline = java.util.UUID.randomUUID().toString();
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.lastModified = LocalDateTime.now();
    }
}