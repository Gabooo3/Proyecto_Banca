package cl.duoc.banquito.controller;

import cl.duoc.banquito.dto.TransaccionDtos.MovimientoCajaRequest;
import cl.duoc.banquito.dto.TransaccionDtos.TransaccionResponse;
import cl.duoc.banquito.dto.TransaccionDtos.TransferenciaRequest;
import cl.duoc.banquito.security.AuthUser;
import cl.duoc.banquito.service.TransaccionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Transacciones", description = "Depósitos, retiros, transferencias y reversas")
@RestController
@RequestMapping("/api/transacciones")
@RequiredArgsConstructor
public class TransaccionController {

    private final TransaccionService transaccionService;

    @Operation(summary = "Todas las transacciones (EJECUTIVO)")
    @GetMapping
    public List<TransaccionResponse> listar() {
        return transaccionService.listarTodas();
    }

    @Operation(summary = "Mis movimientos")
    @GetMapping("/mias")
    public List<TransaccionResponse> mias(@Parameter(hidden = true) @AuthenticationPrincipal AuthUser me) {
        return transaccionService.listarDe(me.id());
    }

    @Operation(summary = "Transferir entre cuentas Banquito")
    @PostMapping("/transferencia")
    @ResponseStatus(HttpStatus.CREATED)
    public TransaccionResponse transferir(@Valid @RequestBody TransferenciaRequest req,
                                          @Parameter(hidden = true) @AuthenticationPrincipal AuthUser me) {
        return transaccionService.transferir(req, me);
    }

    @Operation(summary = "Depósito en caja (EJECUTIVO)")
    @PostMapping("/deposito")
    @ResponseStatus(HttpStatus.CREATED)
    public TransaccionResponse depositar(@Valid @RequestBody MovimientoCajaRequest req,
                                         @Parameter(hidden = true) @AuthenticationPrincipal AuthUser me) {
        return transaccionService.depositar(req, me);
    }

    @Operation(summary = "Retiro en caja (EJECUTIVO)")
    @PostMapping("/retiro")
    @ResponseStatus(HttpStatus.CREATED)
    public TransaccionResponse retirar(@Valid @RequestBody MovimientoCajaRequest req,
                                       @Parameter(hidden = true) @AuthenticationPrincipal AuthUser me) {
        return transaccionService.retirar(req, me);
    }

    @Operation(summary = "Reversar (anular) una transacción (EJECUTIVO)")
    @PostMapping("/{id}/reversa")
    public TransaccionResponse reversar(@PathVariable Long id,
                                        @Parameter(hidden = true) @AuthenticationPrincipal AuthUser me) {
        return transaccionService.reversar(id, me);
    }
}
