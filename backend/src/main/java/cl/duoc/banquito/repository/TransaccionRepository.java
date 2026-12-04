package cl.duoc.banquito.repository;

import cl.duoc.banquito.entity.Transaccion;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface TransaccionRepository extends JpaRepository<Transaccion, Long> {

    List<Transaccion> findAllByOrderByFechaDescIdDesc();

    /** Movimientos donde participa alguna cuenta del usuario (como origen o como destino). */
    @Query("""
            select t from Transaccion t
            left join t.cuentaOrigen o
            left join t.cuentaDestino d
            where o.titular.id = :usuarioId or d.titular.id = :usuarioId
            order by t.fecha desc, t.id desc
            """)
    List<Transaccion> findDelUsuario(@Param("usuarioId") Long usuarioId);

    @Query("select count(t) > 0 from Transaccion t where t.cuentaOrigen.id = :cuentaId or t.cuentaDestino.id = :cuentaId")
    boolean existenMovimientos(@Param("cuentaId") Long cuentaId);

    long countByFechaGreaterThanEqual(LocalDateTime desde);

    /** Bloquea la transaccion para que dos ejecutivos no la reversen al mismo tiempo. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Transaccion t where t.id = :id")
    Optional<Transaccion> findByIdParaActualizar(@Param("id") Long id);
}
