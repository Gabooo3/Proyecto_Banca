package cl.duoc.banquito.service;

import cl.duoc.banquito.dto.TransaccionDtos.MovimientoCajaRequest;
import cl.duoc.banquito.dto.TransaccionDtos.TransaccionResponse;
import cl.duoc.banquito.dto.TransaccionDtos.TransferenciaRequest;
import cl.duoc.banquito.entity.Cuenta;
import cl.duoc.banquito.entity.EstadoTransaccion;
import cl.duoc.banquito.entity.TipoTransaccion;
import cl.duoc.banquito.entity.Transaccion;
import cl.duoc.banquito.entity.Usuario;
import cl.duoc.banquito.exception.ApiException;
import cl.duoc.banquito.repository.CuentaRepository;
import cl.duoc.banquito.repository.TransaccionRepository;
import cl.duoc.banquito.repository.UsuarioRepository;
import cl.duoc.banquito.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Toda operacion que mueve dinero corre dentro de una transaccion de BD y bloquea las filas
 * de las cuentas involucradas (SELECT ... FOR UPDATE). Si algo falla, no se aplica nada.
 */
@Service
@RequiredArgsConstructor
public class TransaccionService {

    private final TransaccionRepository transaccionRepository;
    private final CuentaRepository cuentaRepository;
    private final UsuarioRepository usuarioRepository;

    @Transactional(readOnly = true)
    public List<TransaccionResponse> listarTodas() {
        return transaccionRepository.findAllByOrderByFechaDescIdDesc().stream().map(TransaccionResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<TransaccionResponse> listarDe(Long usuarioId) {
        return transaccionRepository.findDelUsuario(usuarioId).stream().map(TransaccionResponse::from).toList();
    }

    @Transactional
    public TransaccionResponse transferir(TransferenciaRequest req, AuthUser me) {
        Cuenta destinoSinBloqueo = cuentaRepository.findByNumero(req.numeroDestino().trim())
                .orElseThrow(() -> ApiException.notFound("No existe una cuenta con ese número de destino"));
        if (destinoSinBloqueo.getId().equals(req.cuentaOrigenId())) {
            throw ApiException.badRequest("La cuenta de origen y destino no pueden ser la misma");
        }

        // Se bloquean siempre en el mismo orden (id menor primero) para evitar deadlocks
        Long idA = Math.min(req.cuentaOrigenId(), destinoSinBloqueo.getId());
        Long idB = Math.max(req.cuentaOrigenId(), destinoSinBloqueo.getId());
        Cuenta a = bloquear(idA);
        Cuenta b = bloquear(idB);
        Cuenta origen = a.getId().equals(req.cuentaOrigenId()) ? a : b;
        Cuenta destino = origen == a ? b : a;

        if (!me.esEjecutivo() && !origen.getTitular().getId().equals(me.id())) {
            throw ApiException.notFound("Cuenta de origen no encontrada");
        }
        validarOperable(origen, "origen");
        validarOperable(destino, "destino");
        if (origen.getSaldo() < req.monto()) throw ApiException.conflict("Saldo insuficiente en la cuenta de origen");

        origen.setSaldo(origen.getSaldo() - req.monto());
        destino.setSaldo(destino.getSaldo() + req.monto());
        return registrar(TipoTransaccion.TRANSFERENCIA, req.monto(), req.descripcion(), origen, destino, me);
    }

    @Transactional
    public TransaccionResponse depositar(MovimientoCajaRequest req, AuthUser me) {
        Cuenta cuenta = bloquearPorNumero(req.numeroCuenta());
        validarOperable(cuenta, "destino");
        cuenta.setSaldo(cuenta.getSaldo() + req.monto());
        return registrar(TipoTransaccion.DEPOSITO, req.monto(), req.descripcion(), null, cuenta, me);
    }

    @Transactional
    public TransaccionResponse retirar(MovimientoCajaRequest req, AuthUser me) {
        Cuenta cuenta = bloquearPorNumero(req.numeroCuenta());
        validarOperable(cuenta, "origen");
        if (cuenta.getSaldo() < req.monto()) throw ApiException.conflict("Saldo insuficiente para el retiro");
        cuenta.setSaldo(cuenta.getSaldo() - req.monto());
        return registrar(TipoTransaccion.RETIRO, req.monto(), req.descripcion(), cuenta, null, me);
    }

    /** Deshace el efecto de una transaccion. La original queda en el historial marcada como REVERSADA. */
    @Transactional
    public TransaccionResponse reversar(Long id, AuthUser me) {
        Transaccion t = transaccionRepository.findByIdParaActualizar(id)
                .orElseThrow(() -> ApiException.notFound("Transacción no encontrada"));
        if (t.getEstado() == EstadoTransaccion.REVERSADA) throw ApiException.conflict("La transacción ya fue reversada");

        Cuenta origen = null;
        Cuenta destino = null;
        Long idOrigen = t.getCuentaOrigen() != null ? t.getCuentaOrigen().getId() : null;
        Long idDestino = t.getCuentaDestino() != null ? t.getCuentaDestino().getId() : null;
        if (idOrigen != null && idDestino != null && idOrigen > idDestino) {
            destino = bloquear(idDestino);
            origen = bloquear(idOrigen);
        } else {
            if (idOrigen != null) origen = bloquear(idOrigen);
            if (idDestino != null) destino = bloquear(idDestino);
        }

        if (destino != null) {
            if (destino.getSaldo() < t.getMonto()) {
                throw ApiException.conflict("La cuenta " + destino.getNumero() + " ya no tiene saldo para reversar");
            }
            destino.setSaldo(destino.getSaldo() - t.getMonto());
        }
        if (origen != null) {
            origen.setSaldo(origen.getSaldo() + t.getMonto());
        }

        t.setEstado(EstadoTransaccion.REVERSADA);
        t.setReversadaPor(usuario(me));
        t.setFechaReversa(LocalDateTime.now());
        return TransaccionResponse.from(t);
    }

    private TransaccionResponse registrar(TipoTransaccion tipo, Long monto, String descripcion,
                                          Cuenta origen, Cuenta destino, AuthUser me) {
        Transaccion t = new Transaccion();
        t.setTipo(tipo);
        t.setMonto(monto);
        t.setDescripcion(descripcion == null || descripcion.isBlank() ? null : descripcion.trim());
        t.setCuentaOrigen(origen);
        t.setCuentaDestino(destino);
        t.setRealizadaPor(usuario(me));
        return TransaccionResponse.from(transaccionRepository.save(t));
    }

    private void validarOperable(Cuenta c, String rol) {
        if (!c.isActiva()) throw ApiException.conflict("La cuenta de " + rol + " " + c.getNumero() + " está bloqueada");
        if (!c.getTipo().isOperable()) {
            throw ApiException.badRequest("La cuenta de " + rol + " es un producto de crédito y no recibe ni envía dinero");
        }
    }

    private Cuenta bloquear(Long id) {
        return cuentaRepository.findByIdParaActualizar(id)
                .orElseThrow(() -> ApiException.notFound("Cuenta no encontrada"));
    }

    private Cuenta bloquearPorNumero(String numero) {
        Cuenta c = cuentaRepository.findByNumero(numero.trim())
                .orElseThrow(() -> ApiException.notFound("No existe una cuenta con ese número"));
        return bloquear(c.getId());
    }

    private Usuario usuario(AuthUser me) {
        return usuarioRepository.getReferenceById(me.id());
    }
}
