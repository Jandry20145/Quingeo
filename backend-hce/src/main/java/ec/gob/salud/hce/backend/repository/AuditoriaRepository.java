package ec.gob.salud.hce.backend.repository;

import ec.gob.salud.hce.backend.entity.Auditoria;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditoriaRepository extends JpaRepository<Auditoria, Long> {

    List<Auditoria> findTop200ByOrderByFechaDescIdDesc();
}
