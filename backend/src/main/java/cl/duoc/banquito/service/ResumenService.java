package cl.duoc.banquito.service;

import cl.duoc.banquito.dto.ResumenDto;
import cl.duoc.banquito.entity.Rol;
import cl.duoc.banquito.repository.CuentaRepository;
import cl.duoc.banquito.repository.TransaccionRepository;
import cl.duoc.banquito.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
@RequiredArgsConstructor
public class ResumenService {

    private final CuentaRepository cuentaRepository;
    private final UsuarioRepository usuarioRepository;
    private final TransaccionRepository transaccionRepository;

    @Transactional(readOnly = true)
    public ResumenDto obtener() {
        return new ResumenDto(
                cuentaRepository.sumarSaldosActivos(),
                cuentaRepository.count(),
                cuentaRepository.countByActivaFalse(),
                usuarioRepository.countByRol(Rol.CLIENTE),
                transaccionRepository.countByFechaGreaterThanEqual(LocalDate.now().atStartOfDay()));
    }
}
