package ec.gob.salud.hce.backend;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthControllerTest {

    private static final String COOKIE = "HCE_AUTH_TOKEN";

    // Contraseña inicial definida en application-test.properties (HCE_ADMIN_PASSWORD).
    private static final String LOGIN_ADMIN = "{\"username\":\"admin.prueba\",\"password\":\"test_seed_password\"}";

    @Autowired
    private MockMvc mockMvc;

    @Test
    void loginCorrectoEntregaCookieHttpOnlyYPerfilSinContrasena() throws Exception {
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(LOGIN_ADMIN))
                .andExpect(status().isOk())
                .andExpect(cookie().exists(COOKIE))
                .andExpect(cookie().httpOnly(COOKIE, true))
                .andExpect(jsonPath("$.username").value("admin.prueba"))
                .andExpect(jsonPath("$.cargo").value("admin"))
                .andExpect(jsonPath("$.password").doesNotExist());
    }

    @Test
    void contrasenaIncorrectaDevuelve401SinCookie() throws Exception {
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin.prueba\",\"password\":\"incorrecta\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(cookie().doesNotExist(COOKIE));
    }

    @Test
    void sinSesionLaApiDePacientesRechazaLaPeticion() throws Exception {
        mockMvc.perform(get("/api/pacientes")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/sync/down")).andExpect(status().isForbidden());
    }

    @Test
    void laCookieDelLoginDaAccesoALaApi() throws Exception {
        MvcResult login = mockMvc.perform(
                        post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(LOGIN_ADMIN))
                .andReturn();
        Cookie sesion = login.getResponse().getCookie(COOKIE);
        assertThat(sesion).isNotNull();

        mockMvc.perform(get("/api/pacientes").cookie(sesion)).andExpect(status().isOk());
    }

    @Test
    void unTokenManipuladoNoDaAcceso() throws Exception {
        mockMvc.perform(get("/api/pacientes").cookie(new Cookie(COOKIE, "token.falso.invalido")))
                .andExpect(status().isForbidden());
    }

    @Test
    void logoutBorraLaCookie() throws Exception {
        mockMvc.perform(post("/api/auth/logout"))
                .andExpect(status().isOk())
                .andExpect(cookie().maxAge(COOKIE, 0));
    }
}
