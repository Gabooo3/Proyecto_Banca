package cl.duoc.banquito.security;

import cl.duoc.banquito.entity.Rol;

/** Usuario autenticado de la peticion actual (se inyecta con @AuthenticationPrincipal). */
public record AuthUser(Long id, String rut, Rol rol) {

    public boolean esEjecutivo() {
        return rol == Rol.EJECUTIVO;
    }
}
