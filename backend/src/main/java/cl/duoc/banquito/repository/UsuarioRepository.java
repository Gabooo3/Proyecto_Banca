package cl.duoc.banquito.repository;

import cl.duoc.banquito.entity.Rol;
import cl.duoc.banquito.entity.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByRut(String rut);

    boolean existsByRut(String rut);

    boolean existsByRutAndIdNot(String rut, Long id);

    boolean existsByEmail(String email);

    boolean existsByEmailAndIdNot(String email, Long id);

    List<Usuario> findAllByOrderByNombreAsc();

    List<Usuario> findAllByRolOrderByNombreAsc(Rol rol);

    long countByRol(Rol rol);

    long countByRolAndActivoTrue(Rol rol);
}
