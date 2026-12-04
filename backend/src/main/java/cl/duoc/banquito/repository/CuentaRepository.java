package cl.duoc.banquito.repository;

import cl.duoc.banquito.entity.Cuenta;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CuentaRepository extends JpaRepository<Cuenta, Long> {

    Optional<Cuenta> findByNumero(String numero);

    boolean existsByNumero(String numero);

    boolean existsByTitularId(Long titularId);

    List<Cuenta> findAllByOrderByIdAsc();

    List<Cuenta> findAllByTitularIdOrderByIdAsc(Long titularId);

    long countByActivaFalse();

    @Query("select coalesce(sum(c.saldo), 0) from Cuenta c where c.activa = true")
    long sumarSaldosActivos();

    /**
     * SELECT ... FOR UPDATE: bloquea la fila hasta que termine la transaccion.
     * Asi dos transferencias simultaneas no pueden gastar el mismo saldo.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Cuenta c where c.id = :id")
    Optional<Cuenta> findByIdParaActualizar(@Param("id") Long id);
}
