package cl.duoc.banquito.controller;

import cl.duoc.banquito.dto.AuthDtos.AuthResponse;
import cl.duoc.banquito.dto.AuthDtos.CambioClaveRequest;
import cl.duoc.banquito.dto.AuthDtos.LoginRequest;
import cl.duoc.banquito.dto.AuthDtos.RegistroRequest;
import cl.duoc.banquito.dto.UsuarioDtos.UsuarioResponse;
import cl.duoc.banquito.security.AuthUser;
import cl.duoc.banquito.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Auth")
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @Operation(summary = "Iniciar sesión con RUT y clave", description = "Devuelve un JWT.")
    @SecurityRequirements
    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        return authService.login(req);
    }

    @Operation(summary = "Hazte cliente", description = "Crea un CLIENTE con una Cuenta Vista en $0 y devuelve su JWT.")
    @SecurityRequirements
    @PostMapping("/registro")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse registro(@Valid @RequestBody RegistroRequest req) {
        return authService.registrar(req);
    }

    @Operation(summary = "Usuario actual (rol leído desde la BD)")
    @GetMapping("/me")
    public UsuarioResponse me(@Parameter(hidden = true) @AuthenticationPrincipal AuthUser me) {
        return authService.me(me);
    }

    @Operation(summary = "Cambiar mi clave")
    @PutMapping("/clave")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cambiarClave(@Parameter(hidden = true) @AuthenticationPrincipal AuthUser me,
                             @Valid @RequestBody CambioClaveRequest req) {
        authService.cambiarClave(me, req);
    }
}
