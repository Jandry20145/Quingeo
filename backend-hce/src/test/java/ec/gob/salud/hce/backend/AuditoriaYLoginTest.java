package ec.gob.salud.hce.backend;

import ec.gob.salud.hce.backend.entity.Auditoria;
import ec.gob.salud.hce.backend.repository.AuditoriaRepository;
import ec.gob.salud.hce.backend.security.JwtService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuditoriaYLoginTest {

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
    private AuditoriaRepository auditoriaRepository;

    private MockHttpServletRequestBuilder login(String usuario, String password) {
        return post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + usuario + "\",\"password\":\"" + password + "\"}");
    }

    private List<Auditoria> registrosDe(String usuario) {
        return auditoriaRepository.findAll().stream().filter(a -> usuario.equals(a.getUsuario())).toList();
    }

    @Test
    void elLoginCorrectoYElFallidoQuedanRegistrados() throws Exception {
        mockMvc.perform(login("medico.prueba", "test_seed_password")).andExpect(status().isOk());
        mockMvc.perform(login("auditado.fallo", "incorrecta")).andExpect(status().isUnauthorized());

        assertThat(registrosDe("medico.prueba")).extracting(Auditoria::getAccion).contains("LOGIN");
        assertThat(registrosDe("auditado.fallo")).extracting(Auditoria::getAccion).containsExactly("LOGIN_FALLIDO");
    }

    @Test
    void trasCincoFallosSeguidosSeBloqueaElLogin() throws Exception {
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(login("intruso", "clave-" + i)).andExpect(status().isUnauthorized());
        }

        mockMvc.perform(login("intruso", "otra-clave"))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error").exists());
        assertThat(registrosDe("intruso")).extracting(Auditoria::getAccion).contains("LOGIN_BLOQUEADO");
    }

    @Test
    void elBloqueoDeUnUsuarioNoAfectaAOtro() throws Exception {
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(login("otro.intruso", "clave-" + i)).andExpect(status().isUnauthorized());
        }

        mockMvc.perform(login("medico.prueba", "test_seed_password")).andExpect(status().isOk());
    }

    @Test
    void laDescargaDeDatosQuedaRegistradaSinDatosClinicos() throws Exception {
        mockMvc.perform(get("/api/sync/down").cookie(new Cookie(COOKIE, token("medico.prueba"))))
                .andExpect(status().isOk());

        assertThat(registrosDe("medico.prueba"))
                .filteredOn(a -> "DESCARGA_DATOS".equals(a.getAccion()))
                .isNotEmpty()
                .allSatisfy(a -> assertThat(a.getDetalle()).matches("(completa|incremental) pacientes=\\d+ consultas=\\d+"));
    }

    @Test
    void soloElAdministradorVeLaAuditoria() throws Exception {
        mockMvc.perform(get("/api/admin/auditoria").cookie(new Cookie(COOKIE, token("admin.prueba"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
        mockMvc.perform(get("/api/admin/auditoria").cookie(new Cookie(COOKIE, token("medico.prueba"))))
                .andExpect(status().isForbidden());
    }
}
