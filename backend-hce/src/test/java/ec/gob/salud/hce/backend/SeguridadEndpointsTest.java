package ec.gob.salud.hce.backend;

import ec.gob.salud.hce.backend.entity.Usuario;
import ec.gob.salud.hce.backend.repository.UsuarioRepository;
import ec.gob.salud.hce.backend.security.JwtService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SeguridadEndpointsTest {

    private static final String COOKIE = "HCE_AUTH_TOKEN";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private org.springframework.security.core.userdetails.UserDetailsService userDetailsService;

    private String token(String username) {
        return jwtService.generateToken(username, userDetailsService.loadUserByUsername(username).getPassword());
    }

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private CommandLineRunner initData;

    @Test
    void historialDeActividadRequiereSesion() throws Exception {
        mockMvc.perform(get("/api/auth/historial")).andExpect(status().isForbidden());
    }

    @Test
    void soloHealthDeActuatorEsPublico() throws Exception {
        mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());
        mockMvc.perform(get("/actuator/env")).andExpect(status().isForbidden());
    }

    @Test
    void listadoDeUsuariosNoExponeElHash() throws Exception {
        Cookie admin = new Cookie(COOKIE, token("admin.prueba"));

        mockMvc.perform(get("/api/admin/usuarios").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("admin.prueba")))
                .andExpect(content().string(not(containsString("password"))))
                .andExpect(content().string(not(containsString("$2a$"))));
    }

    @Test
    void usuarioNoAdminNoEntraAlPanelDeAdmin() throws Exception {
        Cookie posgradista = new Cookie(COOKIE, token("medico.prueba"));

        mockMvc.perform(get("/api/admin/usuarios").cookie(posgradista))
                .andExpect(status().isForbidden());
    }

    @Test
    @org.springframework.transaction.annotation.Transactional // revierte el cambio: otros tests usan la clave inicial
    void reiniciarNoPisaLaContrasenaCambiada() throws Exception {
        Usuario admin = usuarioRepository.findByUsername("admin.prueba").orElseThrow();
        admin.setPassword(passwordEncoder.encode("clave_cambiada_por_el_usuario"));
        usuarioRepository.save(admin);

        initData.run();

        String hash = usuarioRepository.findByUsername("admin.prueba").orElseThrow().getPassword();
        assertThat(passwordEncoder.matches("clave_cambiada_por_el_usuario", hash)).isTrue();
    }
}
