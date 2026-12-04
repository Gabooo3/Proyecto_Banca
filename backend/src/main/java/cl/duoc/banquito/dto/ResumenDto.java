package cl.duoc.banquito.dto;

/** Indicadores del panel del ejecutivo. */
public record ResumenDto(long saldoTotal, long totalCuentas, long cuentasBloqueadas,
                         long totalClientes, long movimientosHoy) {
}
