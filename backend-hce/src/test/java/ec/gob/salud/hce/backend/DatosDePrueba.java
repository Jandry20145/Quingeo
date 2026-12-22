package ec.gob.salud.hce.backend;

import ec.gob.salud.hce.backend.entity.Usuario;
import ec.gob.salud.hce.backend.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * Solo para los tests: un usuario médico (no administrador) con la misma contraseña que el
 * administrador de prueba, para comprobar permisos.
 */
@Configuration
@Profile("test")
class DatosDePrueba {

    static final String MEDICO = "medico.prueba";

    @Bean
    CommandLineRunner medicoDePrueba(UsuarioRepository repository, PasswordEncoder passwordEncoder,
            @Value("${HCE_ADMIN_PASSWORD}") String password) {
        return args -> {
            if (repository.findByUsername(MEDICO).isPresent()) {
                return;
            }
            Usuario medico = new Usuario();
            medico.setUsername(MEDICO);
            medico.setPassword(passwordEncoder.encode(password));
            medico.setNombres("Médico");
            medico.setApellidos("De prueba");
            medico.setCargo("posgradista");
            repository.save(medico);
        };
    }
}
