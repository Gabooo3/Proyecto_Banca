package cl.duoc.banquito.entity;

import lombok.Getter;

/**
 * Productos del banco. Solo las cuentas "operables" mueven dinero (depositos, retiros y transferencias);
 * la tarjeta y la linea de credito solo informan su cupo.
 */
@Getter
public enum TipoCuenta {
    CUENTA_CORRIENTE("Cuenta Corriente", true),
    CUENTA_AHORRO("Cuenta de Ahorro", true),
    CUENTA_VISTA("Cuenta Vista", true),
    TARJETA_CREDITO("Tarjeta de Crédito", false),
    LINEA_CREDITO("Línea de Crédito", false);

    private final String descripcion;
    private final boolean operable;

    TipoCuenta(String descripcion, boolean operable) {
        this.descripcion = descripcion;
        this.operable = operable;
    }
}
