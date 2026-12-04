package cl.duoc.banquito.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {
    }

    @Schema(description = "Credenciales de acceso")
    public record LoginRequest(
            @Schema(example = "11111111-1") @NotBlank @Size(max = 12) String rut,
            @Schema(example = "Ejecutivo123") @NotBlank @Size(max = 72) String password) {
    }

    /** El registro publico siempre crea un CLIENTE con una Cuenta Vista en $0. */
    @Schema(description = "Alta de cliente desde la web")
    public record RegistroRequest(
            @Schema(example = "12345678-5") @NotBlank @Size(max = 12) String rut,
            @Schema(example = "Camila Soto") @NotBlank @Size(max = 80) String nombre,
            @Schema(example = "camila@correo.cl") @NotBlank @Email @Size(max = 120) String email,
            @Schema(example = "Banquito2026")
            @NotBlank @Size(min = 8, max = 72, message = "debe tener entre 8 y 72 caracteres") String password) {
    }

    public record CambioClaveRequest(
            @NotBlank @Size(max = 72) String actual,
            @NotBlank @Size(min = 8, max = 72, message = "debe tener entre 8 y 72 caracteres") String nueva) {
    }

    @Schema(description = "Token JWT y datos del usuario autenticado")
    public record AuthResponse(String token, UsuarioDtos.UsuarioResponse usuario) {
    }
}
