package cl.duoc.banquito.controller;

import cl.duoc.banquito.dto.CuentaDtos.CuentaCrearRequest;
import cl.duoc.banquito.dto.CuentaDtos.CuentaDestinoResponse;
import cl.duoc.banquito.dto.CuentaDtos.CuentaEditarRequest;
import cl.duoc.banquito.dto.CuentaDtos.CuentaResponse;
import cl.duoc.banquito.security.AuthUser;
import cl.duoc.banquito.service.CuentaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Cuentas", description = "Productos bancarios")
@RestController
@RequestMapping("/api/cuentas")
@RequiredArgsConstructor
public class CuentaController {

    private final CuentaService cuentaService;

    @Operation(summary = "Todas las cuentas del banco (EJECUTIVO)")
    @GetMapping
    public List<CuentaResponse> listar(@RequestParam(required = false) Long titularId) {
        return titularId == null ? cuentaService.listarTodas() : cuentaService.listarDe(titularId);
    }

    @Operation(summary = "Mis cuentas (usuario logueado)")
    @GetMapping("/mias")
    public List<CuentaResponse> mias(@Parameter(hidden = true) @AuthenticationPrincipal AuthUser me) {
        return cuentaService.listarDe(me.id());
    }

    @Operation(summary = "Validar cuenta de destino antes de transferir")
    @GetMapping("/destino/{numero}")
    public CuentaDestinoResponse destino(@PathVariable String numero) {
        return cuentaService.buscarDestino(numero);
    }

    @Operation(summary = "Detalle de una cuenta (el cliente solo puede ver las suyas)")
    @GetMapping("/{id}")
    public CuentaResponse obtener(@PathVariable Long id, @Parameter(hidden = true) @AuthenticationPrincipal AuthUser me) {
        return cuentaService.obtener(id, me);
    }

    @Operation(summary = "Abrir un producto a un cliente (EJECUTIVO)")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CuentaResponse crear(@Valid @RequestBody CuentaCrearRequest req) {
        return cuentaService.crear(req);
    }

    @Operation(summary = "Editar tipo, cupo o bloquear/activar (EJECUTIVO)")
    @PutMapping("/{id}")
    public CuentaResponse actualizar(@PathVariable Long id, @Valid @RequestBody CuentaEditarRequest req) {
        return cuentaService.actualizar(id, req);
    }

    @Operation(summary = "Eliminar una cuenta sin saldo ni movimientos (EJECUTIVO)")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Long id) {
        cuentaService.eliminar(id);
    }
}
