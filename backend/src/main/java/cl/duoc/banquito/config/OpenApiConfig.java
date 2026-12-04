package cl.duoc.banquito.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Swagger con el boton "Authorize" para probar endpoints protegidos con el JWT. */
@Configuration
public class OpenApiConfig {

    private static final String BEARER = "bearerAuth";

    @Bean
    public OpenAPI banquitoOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Banquito API")
                        .version("1.0.0")
                        .description("""
                                API REST de Banquito: autenticación JWT, clientes, cuentas y transacciones.

                                Para probar endpoints protegidos: ejecuta POST /api/auth/login, copia el token \
                                y pégalo en Authorize (sin la palabra Bearer).
                                """))
                .addSecurityItem(new SecurityRequirement().addList(BEARER))
                .components(new Components().addSecuritySchemes(BEARER, new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")));
    }
}
