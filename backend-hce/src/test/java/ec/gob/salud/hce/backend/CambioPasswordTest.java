package ec.gob.salud.hce.backend;

import ec.gob.salud.hce.backend.entity.Usuario;
import ec.gob.salud.hce.backend.repository.UsuarioRepository;
import ec.gob.salud.hce.backend.security.JwtService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CambioPasswordTest {

    private static final String COOKIE = "HCE_AUTH_TOKEN";
    private static final String USUARIO = "cambio.clave";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void cambiarLaContrasenaCierraLasSesionesAnteriores() throws Exception {
        Usuario usuario = usuarioRepository.findByUsername(USUARIO).orElseGet(Usuario::new);
        usuario.setUsername(USUARIO);
        usuario.setPassword(passwordEncoder.encode("clave_inicial_1"));
        usuario.setNombres("Cambio");
        usuario.setApellidos("De clave");
        usuario.setCargo("posgradista");
        usuarioRepository.save(usuario);

        Cookie anterior = new Cookie(COOKIE, jwtService.generateToken(USUARIO, usuario.getPassword()));
        mockMvc.perform(get("/api/sync/down").cookie(anterior)).andExpect(status().isOk());

        String setCookie = mockMvc.perform(post("/api/auth/password").cookie(anterior)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"passwordActual\":\"clave_inicial_1\",\"passwordNueva\":\"clave_nueva_2\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getHeader("Set-Cookie");
        assertThat(setCookie).startsWith(COOKIE + "=").contains("SameSite=Strict");

        // La sesión abierta con la contraseña anterior ya no sirve; la nueva sí.
        mockMvc.perform(get("/api/sync/down").cookie(anterior)).andExpect(status().isForbidden());
        String nuevo = setCookie.substring(COOKIE.length() + 1, setCookie.indexOf(';'));
        mockMvc.perform(get("/api/sync/down").cookie(new Cookie(COOKIE, nuevo))).andExpect(status().isOk());
    }
}
