package cl.duoc.banquito.dto;

import cl.duoc.banquito.entity.Cuenta;
import cl.duoc.banquito.entity.TipoCuenta;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;

public final class CuentaDtos {

    private CuentaDtos() {
    }

    public record CuentaResponse(Long id, String numero, TipoCuenta tipo, String tipoDescripcion,
                                 boolean operable, Long saldo, Long cupo, boolean activa,
                                 Long titularId, String titularNombre, String titularRut,
                                 LocalDateTime creadaEn) {
        public static CuentaResponse from(Cuenta c) {
            return new CuentaResponse(c.getId(), c.getNumero(), c.getTipo(), c.getTipo().getDescripcion(),
                    c.getTipo().isOperable(), c.getSaldo(), c.getCupo(), c.isActiva(),
                    c.getTitular().getId(), c.getTitular().getNombre(), c.getTitular().getRut(),
                    c.getCreadaEn());
        }
    }

    @Schema(description = "Apertura de un producto para un cliente. El numero lo genera el servidor")
    public record CuentaCrearRequest(
            @NotNull Long titularId,
            @NotNull TipoCuenta tipo,
            @Schema(example = "100000") @Min(0) @Max(1_000_000_000) Long saldoInicial,
            @Schema(example = "0") @Min(0) @Max(1_000_000_000) Long cupo) {
    }

    /** El saldo no se edita directamente: solo cambia con depositos, retiros y transferencias. */
    @Schema(description = "Edicion de un producto (tipo, cupo y estado)")
    public record CuentaEditarRequest(
            @NotNull TipoCuenta tipo,
            @NotNull @Min(0) @Max(1_000_000_000) Long cupo,
            @NotNull Boolean activa) {
    }

    /** Datos minimos para confirmar a quien se transfiere, sin exponer saldo ni RUT completo. */
    public record CuentaDestinoResponse(String numero, String tipoDescripcion, String titularNombre) {
    }
}
