package cl.duoc.banquito.config;

import cl.duoc.banquito.entity.*;
import cl.duoc.banquito.repository.CuentaRepository;
import cl.duoc.banquito.repository.TransaccionRepository;
import cl.duoc.banquito.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/** Carga datos de demostracion solo la primera vez (cuando la tabla de usuarios esta vacia). */
@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final UsuarioRepository usuarioRepository;
    private final CuentaRepository cuentaRepository;
    private final TransaccionRepository transaccionRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.ejecutivo-password}")
    private String ejecutivoPassword;

    @Value("${app.seed.cliente-password}")
    private String clientePassword;

    @Override
    @Transactional
    public void run(String... args) {
        if (usuarioRepository.count() > 0) return;

        Usuario ana = usuario("11111111-1", "Ana Muñoz", "ana.munoz@banquito.cl", ejecutivoPassword, Rol.EJECUTIVO);
        Usuario juan = usuario("22222222-2", "Juan Pérez", "juan.perez@correo.cl", clientePassword, Rol.CLIENTE);
        Usuario maria = usuario("33333333-3", "María Rojas", "maria.rojas@correo.cl", clientePassword, Rol.CLIENTE);

        Cuenta juanCorriente = cuenta("0012-3456-7890", juan, TipoCuenta.CUENTA_CORRIENTE, 1_250_000, 500_000, true);
        Cuenta juanAhorro = cuenta("0045-1122-3344", juan, TipoCuenta.CUENTA_AHORRO, 320_000, 0, true);
        cuenta("0033-4455-6677", juan, TipoCuenta.CUENTA_VISTA, 890_000, 0, true);
        cuenta("0066-1234-5678", juan, TipoCuenta.TARJETA_CREDITO, 0, 2_000_000, true);
        Cuenta mariaAhorro = cuenta("0098-7654-3210", maria, TipoCuenta.CUENTA_AHORRO, 4_850_000, 0, true);
        Cuenta mariaCorriente = cuenta("0077-9988-7766", maria, TipoCuenta.CUENTA_CORRIENTE, 980_000, 1_500_000, true);
        cuenta("0022-8899-0011", maria, TipoCuenta.CUENTA_VISTA, 0, 0, false);
        cuenta("0011-2222-3333", maria, TipoCuenta.LINEA_CREDITO, 0, 3_000_000, true);

        // Historial de ejemplo (los saldos de arriba ya consideran estos movimientos)
        LocalDateTime ahora = LocalDateTime.now();
        movimiento(TipoTransaccion.DEPOSITO, 500_000, "Depósito de remuneraciones", null, juanCorriente, ana, ahora.minusDays(6));
        movimiento(TipoTransaccion.TRANSFERENCIA, 150_000, "Arriendo diciembre", juanCorriente, mariaCorriente, juan, ahora.minusDays(4));
        movimiento(TipoTransaccion.TRANSFERENCIA, 45_000, "Devolución préstamo", mariaAhorro, juanAhorro, maria, ahora.minusDays(2));
        movimiento(TipoTransaccion.RETIRO, 60_000, "Retiro en caja", mariaAhorro, null, ana, ahora.minusDays(1));

        log.info("Datos de demostracion cargados: 1 ejecutivo, 2 clientes, 8 productos, 4 movimientos");
    }

    private Usuario usuario(String rut, String nombre, String email, String clave, Rol rol) {
        Usuario u = new Usuario();
        u.setRut(rut);
        u.setNombre(nombre);
        u.setEmail(email);
        u.setPassword(passwordEncoder.encode(clave));
        u.setRol(rol);
        return usuarioRepository.save(u);
    }

    private Cuenta cuenta(String numero, Usuario titular, TipoCuenta tipo, long saldo, long cupo, boolean activa) {
        Cuenta c = new Cuenta();
        c.setNumero(numero);
        c.setTitular(titular);
        c.setTipo(tipo);
        c.setSaldo(saldo);
        c.setCupo(cupo);
        c.setActiva(activa);
        return cuentaRepository.save(c);
    }

    private void movimiento(TipoTransaccion tipo, long monto, String descripcion, Cuenta origen, Cuenta destino,
                            Usuario autor, LocalDateTime fecha) {
        Transaccion t = new Transaccion();
        t.setTipo(tipo);
        t.setMonto(monto);
        t.setDescripcion(descripcion);
        t.setCuentaOrigen(origen);
        t.setCuentaDestino(destino);
        t.setRealizadaPor(autor);
        t.setFecha(fecha);
        transaccionRepository.save(t);
    }
}
