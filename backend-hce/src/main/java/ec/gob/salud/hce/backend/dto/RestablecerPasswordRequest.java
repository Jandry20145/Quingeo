package ec.gob.salud.hce.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

/** Contraseña nueva que fija el administrador para un usuario que olvidó la suya. */
@Getter
@Setter
public class RestablecerPasswordRequest {

    // BCrypt solo considera los primeros 72 bytes.
    @NotBlank(message = "La contraseña nueva es obligatoria")
    @Size(min = 8, max = 72, message = "La contraseña nueva debe tener entre 8 y 72 caracteres")
    private String passwordNueva;
}
