package ec.gob.salud.hce.backend;

import ec.gob.salud.hce.backend.entity.Usuario;
import ec.gob.salud.hce.backend.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;

@SpringBootApplication
public class BackendHceApplication {

	@Value("${HCE_DEFAULT_USER_PASSWORD}")
	private String defaultUserPassword;

	public static void main(String[] args) {
		SpringApplication.run(BackendHceApplication.class, args);
	}

	/**
	 * Crea los usuarios iniciales solo si no existen. Un usuario ya existente
	 * nunca se modifica, para no pisar la contraseña que haya cambiado.
	 */
	@Bean
	public CommandLineRunner initData(UsuarioRepository repository, PasswordEncoder passwordEncoder) {
		return args -> {
			crearSiNoExiste(repository, passwordEncoder, "amora", "Angel Rodolfo", "Mora Nupia", "admin");
			crearSiNoExiste(repository, passwordEncoder, "fvasquez", "Francis", "Vasquez", "posgradista");
		};
	}

	private void crearSiNoExiste(UsuarioRepository repository, PasswordEncoder passwordEncoder,
			String username, String nombres, String apellidos, String cargo) {
		if (repository.findByUsername(username).isPresent()) {
			return;
		}
		// Solo importa al crear: si el usuario ya existe, esta clave no se usa.
		if (defaultUserPassword.startsWith("cambia_esta")) {
			throw new IllegalStateException(
					"HCE_DEFAULT_USER_PASSWORD tiene el valor de ejemplo de .env.example: defina uno propio");
		}
		Usuario usuario = new Usuario();
		usuario.setUsername(username);
		usuario.setPassword(passwordEncoder.encode(defaultUserPassword));
		usuario.setNombres(nombres);
		usuario.setApellidos(apellidos);
		usuario.setCargo(cargo);
		repository.save(usuario);
	}
}
