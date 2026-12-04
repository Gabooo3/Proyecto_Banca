package cl.duoc.banquito.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "cuentas")
@Getter
@Setter
@NoArgsConstructor
public class Cuenta {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Numero visible para el cliente, formato 0000-0000-0000. Lo genera el servidor. */
    @Column(nullable = false, unique = true, length = 14)
    private String numero;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private TipoCuenta tipo;

    /** Pesos chilenos: no tienen decimales, por eso se usa Long. */
    @Column(nullable = false)
    private Long saldo = 0L;

    @Column(nullable = false)
    private Long cupo = 0L;

    @Column(nullable = false)
    private boolean activa = true;

    @ManyToOne(optional = false)
    @JoinColumn(name = "titular_id", nullable = false)
    private Usuario titular;

    @Column(nullable = false, updatable = false)
    private LocalDateTime creadaEn;

    @PrePersist
    void prePersist() {
        if (creadaEn == null) creadaEn = LocalDateTime.now();
    }
}
