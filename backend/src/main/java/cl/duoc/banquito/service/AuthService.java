package cl.duoc.banquito.service;

import cl.duoc.banquito.dto.AuthDtos.AuthResponse;
import cl.duoc.banquito.dto.AuthDtos.CambioClaveRequest;
import cl.duoc.banquito.dto.AuthDtos.LoginRequest;
import cl.duoc.banquito.dto.AuthDtos.RegistroRequest;
import cl.duoc.banquito.dto.UsuarioDtos.UsuarioResponse;
import cl.duoc.banquito.entity.Rol;
import cl.duoc.banquito.entity.TipoCuenta;
import cl.duoc.banquito.entity.Usuario;
import cl.duoc.banquito.exception.ApiException;
import cl.duoc.banquito.repository.UsuarioRepository;
import cl.duoc.banquito.security.AuthUser;
import cl.duoc.banquito.security.JwtService;
import cl.duoc.banquito.util.Rut;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final CuentaService cuentaService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    /** Si el RUT no existe igual se compara contra este hash, asi la respuesta tarda lo mismo. */
    private final String hashRelleno;

    public AuthService(UsuarioRepository usuarioRepository, CuentaService cuentaService,
                       PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.usuarioRepository = usuarioRepository;
        this.cuentaService = cuentaService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.hashRelleno = passwordEncoder.encode("clave-de-relleno-no-usar");
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        String rut = Rut.normalizar(req.rut());
        Optional<Usuario> usuario = rut == null ? Optional.empty() : usuarioRepository.findByRut(rut);
        boolean coincide = passwordEncoder.matches(req.password(),
                usuario.map(Usuario::getPassword).orElse(hashRelleno));
        // Mensaje generico: no se revela si el RUT existe
        if (usuario.isEmpty() || !coincide) {
            throw ApiException.unauthorized("RUT o clave incorrectos");
        }
        if (!usuario.get().isActivo()) {
            throw ApiException.forbidden("Tu usuario está bloqueado. Contacta a tu ejecutivo.");
        }
        return new AuthResponse(jwtService.generar(usuario.get()), UsuarioResponse.from(usuario.get()));
    }

    @Transactional
    public AuthResponse registrar(RegistroRequest req) {
        if (!Rut.esValido(req.rut())) throw ApiException.badRequest("El RUT no es válido");
        String rut = Rut.normalizar(req.rut());
        String email = req.email().trim().toLowerCase();
        if (usuarioRepository.existsByRut(rut)) throw ApiException.conflict("El RUT ya está registrado");
        if (usuarioRepository.existsByEmail(email)) throw ApiException.conflict("El email ya está registrado");

        Usuario u = new Usuario();
        u.setRut(rut);
        u.setNombre(req.nombre().trim());
        u.setEmail(email);
        u.setPassword(passwordEncoder.encode(req.password()));
        u.setRol(Rol.CLIENTE);
        usuarioRepository.save(u);

        cuentaService.abrir(u, TipoCuenta.CUENTA_VISTA, 0L, 0L);
        return new AuthResponse(jwtService.generar(u), UsuarioResponse.from(u));
    }

    @Transactional(readOnly = true)
    public UsuarioResponse me(AuthUser me) {
        return usuarioRepository.findById(me.id())
                .map(UsuarioResponse::from)
                .orElseThrow(() -> ApiException.unauthorized("El usuario no existe"));
    }

    @Transactional
    public void cambiarClave(AuthUser me, CambioClaveRequest req) {
        Usuario u = usuarioRepository.findById(me.id())
                .orElseThrow(() -> ApiException.unauthorized("El usuario no existe"));
        if (!passwordEncoder.matches(req.actual(), u.getPassword())) {
            throw ApiException.badRequest("La clave actual no es correcta");
        }
        if (req.actual().equals(req.nueva())) {
            throw ApiException.badRequest("La nueva clave debe ser distinta a la actual");
        }
        u.setPassword(passwordEncoder.encode(req.nueva()));
    }
}
