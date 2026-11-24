package ec.gob.salud.hce.backend;

import ec.gob.salud.hce.backend.repository.UsuarioRepository;
import ec.gob.salud.hce.backend.security.JwtService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional // cada test revierte sus cambios (usuarios, contraseñas, pacientes)
class ValidacionYErroresTest {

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

    private MockHttpServletRequestBuilder comoUsuario(MockHttpServletRequestBuilder peticion, String username) {
        return peticion.cookie(new Cookie(COOKIE, token(username)))
                .contentType(MediaType.APPLICATION_JSON);
    }

    // --- Cambio de contraseña ---

    @Test
    void elUsuarioPuedeCambiarSuPropiaContrasena() throws Exception {
        mockMvc.perform(comoUsuario(post("/api/auth/password"), "medico.prueba")
                        .content("{\"passwordActual\":\"test_seed_password\",\"passwordNueva\":\"clave-nueva-segura\"}"))
                .andExpect(status().isOk());

        String hash = usuarioRepository.findByUsername("medico.prueba").orElseThrow().getPassword();
        assertThat(passwordEncoder.matches("clave-nueva-segura", hash)).isTrue();
    }

    @Test
    void noSeCambiaLaContrasenaSiLaActualEsIncorrecta() throws Exception {
        mockMvc.perform(comoUsuario(post("/api/auth/password"), "medico.prueba")
                        .content("{\"passwordActual\":\"incorrecta\",\"passwordNueva\":\"clave-nueva-segura\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("La contraseña actual no es correcta"));

        String hash = usuarioRepository.findByUsername("medico.prueba").orElseThrow().getPassword();
        assertThat(passwordEncoder.matches("test_seed_password", hash)).isTrue();
    }

    @Test
    void laContrasenaNuevaDebeTenerAlMenosOchoCaracteres() throws Exception {
        mockMvc.perform(comoUsuario(post("/api/auth/password"), "medico.prueba")
                        .content("{\"passwordActual\":\"test_seed_password\",\"passwordNueva\":\"corta\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void cambiarLaContrasenaExigeSesion() throws Exception {
        mockMvc.perform(post("/api/auth/password").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"passwordActual\":\"x\",\"passwordNueva\":\"clave-nueva-segura\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void elAdministradorRestableceLaContrasenaDeOtroUsuario() throws Exception {
        mockMvc.perform(comoUsuario(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/admin/usuarios/medico.prueba/password"), "admin.prueba")
                        .content("{\"passwordNueva\":\"clave-restablecida-1\"}"))
                .andExpect(status().isOk());

        String hash = usuarioRepository.findByUsername("medico.prueba").orElseThrow().getPassword();
        assertThat(passwordEncoder.matches("clave-restablecida-1", hash)).isTrue();
    }

    @Test
    void soloElAdministradorPuedeRestablecerContrasenas() throws Exception {
        mockMvc.perform(comoUsuario(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/admin/usuarios/admin.prueba/password"), "medico.prueba")
                        .content("{\"passwordNueva\":\"clave-restablecida-1\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void restablecerParaUnUsuarioInexistenteDevuelve400() throws Exception {
        mockMvc.perform(comoUsuario(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/admin/usuarios/nadie/password"), "admin.prueba")
                        .content("{\"passwordNueva\":\"clave-restablecida-1\"}"))
                .andExpect(status().isBadRequest());
    }

    // --- Validaciones ---

    @Test
    void crearUsuarioConContrasenaCortaSeRechaza() throws Exception {
        mockMvc.perform(comoUsuario(post("/api/admin/usuarios"), "admin.prueba")
                        .content("{\"username\":\"nuevo\",\"password\":\"123\",\"nombres\":\"N\",\"apellidos\":\"A\",\"cargo\":\"medico\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.password").exists());

        assertThat(usuarioRepository.findByUsername("nuevo")).isEmpty();
    }

    @Test
    void crearUsuarioValidoFunciona() throws Exception {
        mockMvc.perform(comoUsuario(post("/api/admin/usuarios"), "admin.prueba")
                        .content("{\"username\":\"nuevo.medico\",\"password\":\"clave-inicial-1\",\"nombres\":\"Nuevo\",\"apellidos\":\"Medico\",\"cargo\":\"medico\"}"))
                .andExpect(status().isOk());

        assertThat(usuarioRepository.findByUsername("nuevo.medico")).isPresent();
    }

    @Test
    void unaConsultaConSaturacionImposibleSeRechaza() throws Exception {
        mockMvc.perform(comoUsuario(post("/api/consultas"), "medico.prueba")
                        .content("{\"idPaciente\":1,\"spo2\":250}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.spo2").exists());
    }

    @Test
    void loginSinDatosSeRechazaComoPeticionInvalida() throws Exception {
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
    }

    // --- Errores ---

    @Test
    void unJsonMalFormadoDevuelve400YNo500() throws Exception {
        mockMvc.perform(comoUsuario(post("/api/consultas"), "medico.prueba").content("{esto no es json"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void unErrorInternoNoRevelaDetallesAlCliente() throws Exception {
        // El paciente no existe: el servicio lanza una excepción interna.
        mockMvc.perform(comoUsuario(post("/api/consultas"), "medico.prueba")
                        .content("{\"idPaciente\":999999,\"motivo\":\"Control\"}"))
                .andExpect(status().isInternalServerError())
                .andExpect(content().string(containsString("Error interno del servidor")))
                .andExpect(content().string(not(containsString("Paciente no encontrado"))))
                .andExpect(content().string(not(containsString("Exception"))));
    }

    @Test
    void unaSubidaConDatosInvalidosRespondeConElMotivo() throws Exception {
        mockMvc.perform(comoUsuario(post("/api/sync/up"), "medico.prueba")
                        .content("{\"type\":\"CREATE\",\"entity\":\"paciente\",\"data\":{\"cedula\":\"1710034066\",\"primerNombre\":\"Ana\",\"apellidoPaterno\":\"Prueba\"}}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("Cédula ecuatoriana inválida")));
    }

    @Test
    void laDescargaConUnSinceInvalidoDevuelve400() throws Exception {
        mockMvc.perform(comoUsuario(get("/api/sync/down").param("since", "ayer"), "medico.prueba"))
                .andExpect(status().isBadRequest());
    }
}
