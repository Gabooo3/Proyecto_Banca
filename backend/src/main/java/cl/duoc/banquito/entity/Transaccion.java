package cl.duoc.banquito.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Movimiento de dinero.
 * - DEPOSITO: solo cuentaDestino.
 * - RETIRO: solo cuentaOrigen.
 * - TRANSFERENCIA: cuentaOrigen y cuentaDestino.
 */
@Entity
@Table(name = "transacciones", indexes = @Index(name = "idx_transaccion_fecha", columnList = "fecha"))
@Getter
@Setter
@NoArgsConstructor
public class Transaccion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TipoTransaccion tipo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EstadoTransaccion estado = EstadoTransaccion.COMPLETADA;

    @Column(nullable = false)
    private Long monto;

    @Column(length = 140)
    private String descripcion;

    @ManyToOne
    @JoinColumn(name = "cuenta_origen_id")
    private Cuenta cuentaOrigen;

    @ManyToOne
    @JoinColumn(name = "cuenta_destino_id")
    private Cuenta cuentaDestino;

    @ManyToOne(optional = false)
    @JoinColumn(name = "realizada_por_id", nullable = false)
    private Usuario realizadaPor;

    @Column(nullable = false)
    private LocalDateTime fecha;

    @ManyToOne
    @JoinColumn(name = "reversada_por_id")
    private Usuario reversadaPor;

    private LocalDateTime fechaReversa;

    @PrePersist
    void prePersist() {
        if (fecha == null) fecha = LocalDateTime.now();
    }
}
