package cl.duoc.banquito.dto;

import cl.duoc.banquito.entity.Rol;
import cl.duoc.banquito.entity.Usuario;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class UsuarioDtos {

    private UsuarioDtos() {
    }

    public record UsuarioResponse(Long id, String rut, String nombre, String email, Rol rol,
                                  boolean activo, LocalDateTime creadoEn) {
        public static UsuarioResponse from(Usuario u) {
            return new UsuarioResponse(u.getId(), u.getRut(), u.getNombre(), u.getEmail(), u.getRol(),
                    u.isActivo(), u.getCreadoEn());
        }
    }

    /** Al editar, si password viene vacio se mantiene la clave actual. */
    @Schema(description = "Datos para crear o editar un usuario")
    public record UsuarioRequest(
            @Schema(example = "12345678-5") @NotBlank @Size(max = 12) String rut,
            @Schema(example = "Camila Soto") @NotBlank @Size(max = 80) String nombre,
            @Schema(example = "camila@correo.cl") @NotBlank @Email @Size(max = 120) String email,
            @Schema(example = "Banquito2026") @Size(max = 72) String password,
            @NotNull Rol rol,
            Boolean activo) {
    }
}
