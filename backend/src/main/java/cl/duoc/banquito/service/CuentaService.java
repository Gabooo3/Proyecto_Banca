package cl.duoc.banquito.service;

import cl.duoc.banquito.dto.CuentaDtos.CuentaCrearRequest;
import cl.duoc.banquito.dto.CuentaDtos.CuentaDestinoResponse;
import cl.duoc.banquito.dto.CuentaDtos.CuentaEditarRequest;
import cl.duoc.banquito.dto.CuentaDtos.CuentaResponse;
import cl.duoc.banquito.entity.Cuenta;
import cl.duoc.banquito.entity.Rol;
import cl.duoc.banquito.entity.TipoCuenta;
import cl.duoc.banquito.entity.Usuario;
import cl.duoc.banquito.exception.ApiException;
import cl.duoc.banquito.repository.CuentaRepository;
import cl.duoc.banquito.repository.TransaccionRepository;
import cl.duoc.banquito.repository.UsuarioRepository;
import cl.duoc.banquito.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CuentaService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final CuentaRepository cuentaRepository;
    private final UsuarioRepository usuarioRepository;
    private final TransaccionRepository transaccionRepository;

    @Transactional(readOnly = true)
    public List<CuentaResponse> listarTodas() {
        return cuentaRepository.findAllByOrderByIdAsc().stream().map(CuentaResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<CuentaResponse> listarDe(Long titularId) {
        return cuentaRepository.findAllByTitularIdOrderByIdAsc(titularId).stream().map(CuentaResponse::from).toList();
    }

    /** Un cliente solo ve sus cuentas. Si pide una ajena recibe 404 (no se confirma que exista). */
    @Transactional(readOnly = true)
    public CuentaResponse obtener(Long id, AuthUser me) {
        Cuenta c = cuentaRepository.findById(id).orElseThrow(() -> ApiException.notFound("Cuenta no encontrada"));
        if (!me.esEjecutivo() && !c.getTitular().getId().equals(me.id())) {
            throw ApiException.notFound("Cuenta no encontrada");
        }
        return CuentaResponse.from(c);
    }

    @Transactional(readOnly = true)
    public CuentaDestinoResponse buscarDestino(String numero) {
        Cuenta c = cuentaRepository.findByNumero(numero.trim())
                .filter(Cuenta::isActiva)
                .filter(x -> x.getTipo().isOperable())
                .orElseThrow(() -> ApiException.notFound("No existe una cuenta activa con ese número"));
        return new CuentaDestinoResponse(c.getNumero(), c.getTipo().getDescripcion(),
                enmascararNombre(c.getTitular().getNombre()));
    }

    @Transactional
    public CuentaResponse crear(CuentaCrearRequest req) {
        Usuario titular = usuarioRepository.findById(req.titularId())
                .orElseThrow(() -> ApiException.notFound("Cliente no encontrado"));
        if (titular.getRol() != Rol.CLIENTE) throw ApiException.badRequest("Solo los clientes pueden tener productos");
        long saldo = req.saldoInicial() == null ? 0 : req.saldoInicial();
        long cupo = req.cupo() == null ? 0 : req.cupo();
        if (!req.tipo().isOperable() && saldo > 0) {
            throw ApiException.badRequest("Los productos de crédito no tienen saldo inicial, solo cupo");
        }
        return CuentaResponse.from(abrir(titular, req.tipo(), saldo, cupo));
    }

    /** Usado tambien por el registro publico (abre una Cuenta Vista en $0). */
    @Transactional
    public Cuenta abrir(Usuario titular, TipoCuenta tipo, long saldo, long cupo) {
        Cuenta c = new Cuenta();
        c.setNumero(generarNumero());
        c.setTitular(titular);
        c.setTipo(tipo);
        c.setSaldo(saldo);
        c.setCupo(cupo);
        c.setActiva(true);
        return cuentaRepository.save(c);
    }

    @Transactional
    public CuentaResponse actualizar(Long id, CuentaEditarRequest req) {
        Cuenta c = cuentaRepository.findByIdParaActualizar(id)
                .orElseThrow(() -> ApiException.notFound("Cuenta no encontrada"));
        if (!req.tipo().isOperable() && c.getSaldo() != 0) {
            throw ApiException.conflict("La cuenta tiene saldo: no se puede convertir en un producto de crédito");
        }
        c.setTipo(req.tipo());
        c.setCupo(req.cupo());
        c.setActiva(req.activa());
        return CuentaResponse.from(c);
    }

    @Transactional
    public void eliminar(Long id) {
        Cuenta c = cuentaRepository.findByIdParaActualizar(id)
                .orElseThrow(() -> ApiException.notFound("Cuenta no encontrada"));
        if (c.getSaldo() != 0) throw ApiException.conflict("Solo se pueden eliminar cuentas con saldo $0");
        if (transaccionRepository.existenMovimientos(id)) {
            throw ApiException.conflict("La cuenta tiene movimientos: bloquéala en lugar de eliminarla");
        }
        cuentaRepository.delete(c);
    }

    private String generarNumero() {
        for (int i = 0; i < 20; i++) {
            String numero = String.format("%04d-%04d-%04d",
                    RANDOM.nextInt(10_000), RANDOM.nextInt(10_000), RANDOM.nextInt(10_000));
            if (!cuentaRepository.existsByNumero(numero)) return numero;
        }
        throw new IllegalStateException("No se pudo generar un numero de cuenta unico");
    }

    /** "Maria Rojas Perez" -> "Maria R. P." */
    static String enmascararNombre(String nombre) {
        String[] partes = nombre.trim().split("\\s+");
        StringBuilder sb = new StringBuilder(partes[0]);
        for (int i = 1; i < partes.length; i++) {
            sb.append(' ').append(partes[i].charAt(0)).append('.');
        }
        return sb.toString();
    }
}
