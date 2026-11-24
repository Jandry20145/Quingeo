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

	// Administrador inicial: usuario y contraseña vienen del entorno (.env), nunca del código.
	@Value("${HCE_ADMIN_USERNAME}")
	private String adminUsername;

	@Value("${HCE_ADMIN_PASSWORD}")
	private String adminPassword;

	public static void main(String[] args) {
		SpringApplication.run(BackendHceApplication.class, args);
	}

	/**
	 * Crea el administrador inicial solo si no existe. Un usuario ya existente nunca se
	 * modifica, para no pisar la contraseña que haya cambiado desde la aplicación.
	 */
	@Bean
	public CommandLineRunner initData(UsuarioRepository repository, PasswordEncoder passwordEncoder) {
		return args -> {
			String username = adminUsername == null ? "" : adminUsername.trim();
			if (username.isEmpty()) {
				throw new IllegalStateException("Defina HCE_ADMIN_USERNAME con el usuario administrador inicial");
			}
			if (repository.findByUsername(username).isPresent()) {
				return;
			}
			if (adminPassword == null || adminPassword.length() < 8 || adminPassword.startsWith("cambia_esta")) {
				throw new IllegalStateException(
						"HCE_ADMIN_PASSWORD debe tener al menos 8 caracteres y no ser el valor de ejemplo de .env.example");
			}
			Usuario admin = new Usuario();
			admin.setUsername(username);
			admin.setPassword(passwordEncoder.encode(adminPassword));
			admin.setNombres(username);
			admin.setApellidos("");
			admin.setCargo("admin");
			repository.save(admin);
		};
	}
}
