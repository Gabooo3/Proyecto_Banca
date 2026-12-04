package cl.duoc.banquito.dto;

import cl.duoc.banquito.entity.Cuenta;
import cl.duoc.banquito.entity.EstadoTransaccion;
import cl.duoc.banquito.entity.TipoTransaccion;
import cl.duoc.banquito.entity.Transaccion;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class TransaccionDtos {

    private TransaccionDtos() {
    }

    public record TransaccionResponse(Long id, TipoTransaccion tipo, EstadoTransaccion estado, Long monto,
                                      String descripcion, String cuentaOrigen, String titularOrigen,
                                      String cuentaDestino, String titularDestino, String realizadaPor,
                                      LocalDateTime fecha, String reversadaPor, LocalDateTime fechaReversa) {
        public static TransaccionResponse from(Transaccion t) {
            Cuenta o = t.getCuentaOrigen();
            Cuenta d = t.getCuentaDestino();
            return new TransaccionResponse(t.getId(), t.getTipo(), t.getEstado(), t.getMonto(), t.getDescripcion(),
                    o != null ? o.getNumero() : null, o != null ? o.getTitular().getNombre() : null,
                    d != null ? d.getNumero() : null, d != null ? d.getTitular().getNombre() : null,
                    t.getRealizadaPor().getNombre(), t.getFecha(),
                    t.getReversadaPor() != null ? t.getReversadaPor().getNombre() : null, t.getFechaReversa());
        }
    }

    @Schema(description = "Transferencia entre cuentas Banquito")
    public record TransferenciaRequest(
            @NotNull Long cuentaOrigenId,
            @Schema(example = "0098-7654-3210") @NotBlank @Size(max = 14) String numeroDestino,
            @Schema(example = "25000") @NotNull @Min(value = 1, message = "debe ser mayor a 0")
            @Max(value = 5_000_000, message = "el máximo por transferencia es $5.000.000") Long monto,
            @Schema(example = "Pago arriendo") @Size(max = 140) String descripcion) {
    }

    @Schema(description = "Deposito o retiro en caja, realizado por un ejecutivo")
    public record MovimientoCajaRequest(
            @Schema(example = "0012-3456-7890") @NotBlank @Size(max = 14) String numeroCuenta,
            @Schema(example = "50000") @NotNull @Min(value = 1, message = "debe ser mayor a 0")
            @Max(value = 50_000_000, message = "el máximo por operación es $50.000.000") Long monto,
            @Size(max = 140) String descripcion) {
    }
}
