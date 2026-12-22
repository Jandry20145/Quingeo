package ec.gob.salud.hce.backend.security;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class IntentosLoginTest {

    @Test
    void bloqueaTrasCincoFallosDelMismoUsuarioEIp() {
        IntentosLogin intentos = new IntentosLogin();
        for (int i = 0; i < IntentosLogin.MAXIMO_FALLOS; i++) {
            assertFalse(intentos.estaBloqueado("Jandry", "10.0.0.1"));
            intentos.registrarFallo("Jandry", "10.0.0.1");
        }
        assertTrue(intentos.estaBloqueado("jandry ", "10.0.0.1"));
        assertFalse(intentos.estaBloqueado("Jandry", "10.0.0.2"));
    }

    @Test
    void unAccesoCorrectoReiniciaElConteo() {
        IntentosLogin intentos = new IntentosLogin();
        for (int i = 0; i < IntentosLogin.MAXIMO_FALLOS; i++) {
            intentos.registrarFallo("medico", "10.0.0.1");
        }
        intentos.registrarExito("medico", "10.0.0.1");
        assertFalse(intentos.estaBloqueado("medico", "10.0.0.1"));
    }

    @Test
    void muchosUsuariosDistintosNoRompenElBloqueo() {
        IntentosLogin intentos = new IntentosLogin();
        for (int i = 0; i <= IntentosLogin.LIMITE_REGISTROS + 5; i++) {
            intentos.registrarFallo("usuario" + i, "10.0.0.9");
        }
        for (int i = 0; i < IntentosLogin.MAXIMO_FALLOS; i++) {
            intentos.registrarFallo("victima", "10.0.0.9");
        }
        assertTrue(intentos.estaBloqueado("victima", "10.0.0.9"));
    }
}
