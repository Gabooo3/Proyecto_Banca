package cl.duoc.banquito.service;

import cl.duoc.banquito.dto.UsuarioDtos.UsuarioRequest;
import cl.duoc.banquito.dto.UsuarioDtos.UsuarioResponse;
import cl.duoc.banquito.entity.Rol;
import cl.duoc.banquito.entity.Usuario;
import cl.duoc.banquito.exception.ApiException;
import cl.duoc.banquito.repository.CuentaRepository;
import cl.duoc.banquito.repository.UsuarioRepository;
import cl.duoc.banquito.security.AuthUser;
import cl.duoc.banquito.util.Rut;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final CuentaRepository cuentaRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public List<UsuarioResponse> listar(Rol rol) {
        List<Usuario> lista = rol == null
                ? usuarioRepository.findAllByOrderByNombreAsc()
                : usuarioRepository.findAllByRolOrderByNombreAsc(rol);
        return lista.stream().map(UsuarioResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public UsuarioResponse obtener(Long id) {
        return UsuarioResponse.from(buscar(id));
    }

    @Transactional
    public UsuarioResponse crear(UsuarioRequest req) {
        String rut = validarRut(req.rut());
        String email = req.email().trim().toLowerCase();
        if (usuarioRepository.existsByRut(rut)) throw ApiException.conflict("El RUT ya está registrado");
        if (usuarioRepository.existsByEmail(email)) throw ApiException.conflict("El email ya está registrado");
        if (req.password() == null || req.password().length() < 8) {
            throw ApiException.badRequest("La clave debe tener al menos 8 caracteres");
        }
        Usuario u = new Usuario();
        u.setRut(rut);
        u.setNombre(req.nombre().trim());
        u.setEmail(email);
        u.setPassword(passwordEncoder.encode(req.password()));
        u.setRol(req.rol());
        u.setActivo(req.activo() == null || req.activo());
        return UsuarioResponse.from(usuarioRepository.save(u));
    }

    @Transactional
    public UsuarioResponse actualizar(Long id, UsuarioRequest req, AuthUser me) {
        Usuario u = buscar(id);
        String rut = validarRut(req.rut());
        String email = req.email().trim().toLowerCase();
        if (usuarioRepository.existsByRutAndIdNot(rut, id)) throw ApiException.conflict("El RUT ya está registrado");
        if (usuarioRepository.existsByEmailAndIdNot(email, id)) throw ApiException.conflict("El email ya está registrado");

        boolean activo = req.activo() == null ? u.isActivo() : req.activo();
        boolean esYoMismo = Objects.equals(id, me.id());
        if (esYoMismo && (req.rol() != u.getRol() || !activo)) {
            throw ApiException.badRequest("No puedes cambiar tu propio rol ni bloquearte");
        }
        boolean dejaDeSerEjecutivoActivo = u.esEjecutivo() && u.isActivo() && (req.rol() != Rol.EJECUTIVO || !activo);
        if (dejaDeSerEjecutivoActivo && usuarioRepository.countByRolAndActivoTrue(Rol.EJECUTIVO) <= 1) {
            throw ApiException.conflict("Debe quedar al menos un ejecutivo activo");
        }
        if (req.rol() == Rol.EJECUTIVO && cuentaRepository.existsByTitularId(id)) {
            throw ApiException.conflict("Un usuario con productos contratados no puede ser ejecutivo");
        }

        u.setRut(rut);
        u.setNombre(req.nombre().trim());
        u.setEmail(email);
        u.setRol(req.rol());
        u.setActivo(activo);
        if (req.password() != null && !req.password().isBlank()) {
            if (req.password().length() < 8) throw ApiException.badRequest("La clave debe tener al menos 8 caracteres");
            u.setPassword(passwordEncoder.encode(req.password()));
        }
        return UsuarioResponse.from(u);
    }

    @Transactional
    public void eliminar(Long id, AuthUser me) {
        Usuario u = buscar(id);
        if (Objects.equals(id, me.id())) throw ApiException.badRequest("No puedes eliminar tu propio usuario");
        if (cuentaRepository.existsByTitularId(id)) {
            throw ApiException.conflict("El cliente tiene productos asociados. Ciérralos o bloquea al usuario.");
        }
        if (u.esEjecutivo() && u.isActivo() && usuarioRepository.countByRolAndActivoTrue(Rol.EJECUTIVO) <= 1) {
            throw ApiException.conflict("Debe quedar al menos un ejecutivo activo");
        }
        usuarioRepository.delete(u);
    }

    private Usuario buscar(Long id) {
        return usuarioRepository.findById(id).orElseThrow(() -> ApiException.notFound("Usuario no encontrado"));
    }

    private String validarRut(String rut) {
        if (!Rut.esValido(rut)) throw ApiException.badRequest("El RUT no es válido");
        return Rut.normalizar(rut);
    }
}
