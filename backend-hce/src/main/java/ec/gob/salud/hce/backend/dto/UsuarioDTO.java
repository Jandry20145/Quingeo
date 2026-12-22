package ec.gob.salud.hce.backend.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class UsuarioDTO {
    @NotBlank(message = "El usuario es obligatorio")
    @Pattern(regexp = "^[A-Za-z0-9._-]{3,50}$", message = "El usuario debe tener de 3 a 50 letras, números, punto, guion o guion bajo")
    private String username;
    @NotBlank(message = "La contraseña es obligatoria")
    @Size(min = 8, max = 72, message = "La contraseña debe tener entre 8 y 72 caracteres")
    private String password;
    @NotBlank(message = "Los nombres son obligatorios")
    @Size(max = 100)
    private String nombres;
    @NotBlank(message = "Los apellidos son obligatorios")
    @Size(max = 100)
    private String apellidos;
    @NotBlank(message = "El cargo es obligatorio")
    @Pattern(regexp = "^[A-Za-z]{3,30}$", message = "El cargo debe ser una sola palabra de 3 a 30 letras")
    private String cargo;
}
