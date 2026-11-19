package ec.gob.salud.hce.backend.dto;

import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class LoginRequest {
    @NotBlank(message = "El usuario es obligatorio")
    @Size(max = 50)
    private String username;
    @NotBlank(message = "La contraseña es obligatoria")
    @Size(max = 200)
    private String password;
}
