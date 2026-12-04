package cl.duoc.banquito.controller;

import cl.duoc.banquito.dto.ResumenDto;
import cl.duoc.banquito.service.ResumenService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@Tag(name = "Resumen")
@RestController
@RequiredArgsConstructor
public class ResumenController {

    private final ResumenService resumenService;

    @Operation(summary = "Indicadores del panel (EJECUTIVO)")
    @GetMapping("/api/resumen")
    public ResumenDto resumen() {
        return resumenService.obtener();
    }

    @Operation(summary = "Chequeo de salud (público)", description = "Útil para verificar que la API responde en AWS.")
    @SecurityRequirements
    @GetMapping("/api/health")
    public Map<String, String> health() {
        return Map.of("status", "ok");
    }
}
