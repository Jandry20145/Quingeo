package ec.gob.salud.hce.backend.controller;

import ec.gob.salud.hce.backend.dto.LoginRequest;
import ec.gob.salud.hce.backend.entity.Usuario;
import ec.gob.salud.hce.backend.repository.ConsultaRepository;
import ec.gob.salud.hce.backend.repository.UsuarioRepository;
import ec.gob.salud.hce.backend.security.JwtService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
// Nota: El CORS se maneja globalmente en tu WebConfig para evitar conflictos con allowCredentials
public class AuthController {

    private static final String AUTH_COOKIE_NAME = "HCE_AUTH_TOKEN";

    private final AuthenticationManager authenticationManager;
    private final UsuarioRepository usuarioRepository;
    private final ConsultaRepository consultaRepository;
    private final JwtService jwtService;
    private final org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;
    private final ec.gob.salud.hce.backend.security.IntentosLogin intentosLogin;
    private final ec.gob.salud.hce.backend.service.AuditoriaService auditoria;

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@jakarta.validation.Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest) {
        String ip = httpRequest.getRemoteAddr();
        if (intentosLogin.estaBloqueado(request.getUsername(), ip)) {
            auditoria.registrar(request.getUsername(), "LOGIN_BLOQUEADO", null, httpRequest);
            Map<String, Object> bloqueado = new HashMap<>();
            bloqueado.put("success", false);
            bloqueado.put("error", "Demasiados intentos fallidos. Espere 15 minutos e inténtelo de nuevo.");
            return ResponseEntity.status(429).body(bloqueado);
        }

        try {
            Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword())
            );
            SecurityContextHolder.getContext().setAuthentication(authentication);

            Usuario usuarioReal = usuarioRepository.findByUsername(request.getUsername())
                    .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));

            String token = jwtService.generateToken(usuarioReal.getUsername(), usuarioReal.getPassword());
            intentosLogin.registrarExito(request.getUsername(), ip);
            auditoria.registrar(usuarioReal.getUsername(), "LOGIN", null, httpRequest);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("mensaje", "Login exitoso");
            response.put("username", usuarioReal.getUsername());
            response.put("nombres", usuarioReal.getNombres());
            response.put("apellidos", usuarioReal.getApellidos());
            response.put("cargo", usuarioReal.getCargo());

            return ResponseEntity.ok()
                    .header(HttpHeaders.SET_COOKIE, buildAuthCookie(token, httpRequest.isSecure()).toString())
                    .body(response);
        } catch (Exception e) {
            intentosLogin.registrarFallo(request.getUsername(), ip);
            auditoria.registrar(request.getUsername(), "LOGIN_FALLIDO", null, httpRequest);
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("error", "Credenciales incorrectas");
            return ResponseEntity.status(401).body(errorResponse);
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, Object>> logout(HttpServletRequest httpRequest) {
        auditoria.registrar("LOGOUT", null, httpRequest);
        SecurityContextHolder.clearContext();

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("mensaje", "Logout exitoso");

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, clearAuthCookie(httpRequest.isSecure()).toString())
                .body(response);
    }

    private ResponseCookie buildAuthCookie(String token, boolean secure) {
        return ResponseCookie.from(AUTH_COOKIE_NAME, token)
                .httpOnly(true)
                .secure(secure)
                .path("/")
                .sameSite("Strict")
                .maxAge(jwtService.getExpirationSeconds())
                .build();
    }

    private ResponseCookie clearAuthCookie(boolean secure) {
        return ResponseCookie.from(AUTH_COOKIE_NAME, "")
                .httpOnly(true)
                .secure(secure)
                .path("/")
                .sameSite("Strict")
                .maxAge(0)
                .build();
    }

    /**
     * Endpoint para el historial de actividad.
     * Mapea las consultas registradas en la base de datos MySQL.
     */
    @GetMapping("/historial")
    public ResponseEntity<List<Map<String, Object>>> getHistorial() {
        List<Map<String, Object>> historial = consultaRepository.findAll().stream().map(c -> {
            Map<String, Object> actividad = new HashMap<>();
            actividad.put("id", c.getIdConsulta());
            actividad.put("usuarioNombre", c.getUsuarioMedico() != null ? c.getUsuarioMedico() : "Médico no asignado");
            actividad.put("accion", "CONSULTA REGISTRADA");
            if (c.getPaciente() != null) {
                actividad.put("pacienteNombre",
                        c.getPaciente().getPrimerNombre() + " " + c.getPaciente().getApellidoPaterno());
            } else {
                actividad.put("pacienteNombre", "Paciente no identificado");
            }
            actividad.put("fechaHora", c.getFechaCreacion());
            return actividad;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(historial);
    }

    /**
     * Cambia la contraseña del usuario que tiene la sesión iniciada.
     */
    @PostMapping("/password")
    public ResponseEntity<Map<String, Object>> cambiarPassword(
            @jakarta.validation.Valid @RequestBody ec.gob.salud.hce.backend.dto.CambioPasswordRequest request,
            Authentication authentication, HttpServletRequest httpRequest) {
        Usuario usuario = usuarioRepository.findByUsername(authentication.getName())
                .orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado"));

        if (!passwordEncoder.matches(request.getPasswordActual(), usuario.getPassword())) {
            throw new IllegalArgumentException("La contraseña actual no es correcta");
        }
        if (passwordEncoder.matches(request.getPasswordNueva(), usuario.getPassword())) {
            throw new IllegalArgumentException("La contraseña nueva debe ser distinta de la actual");
        }

        usuario.setPassword(passwordEncoder.encode(request.getPasswordNueva()));
        usuarioRepository.save(usuario);
        auditoria.registrar("CAMBIO_PASSWORD", null, httpRequest);

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("mensaje", "Contraseña actualizada");
        // Las demás sesiones quedan cerradas; esta sigue con un token nuevo.
        String token = jwtService.generateToken(usuario.getUsername(), usuario.getPassword());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, buildAuthCookie(token, httpRequest.isSecure()).toString())
                .body(response);
    }

}
