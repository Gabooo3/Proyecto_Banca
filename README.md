# Banquito

Banca en línea fullstack: sitio público con beneficios, login por RUT y panel según rol
(**cliente** y **ejecutivo**), con cuentas, transferencias, operaciones de caja y reversas.

| Capa | Tecnología |
|------|------------|
| Frontend | React 19 + Vite + TypeScript + React Router 7 + Bootstrap 5 |
| Backend | Spring Boot 3.5 (Java 21) + Spring Security + JWT + JPA |
| Base de datos | MySQL 8.4 |
| Contenedores | Docker + Docker Compose |
| Nube | AWS: EC2 (API + MySQL) y S3 (frontend) |

```
Proyecto_Banca/
├── backend/                 API REST Spring Boot
│   ├── Dockerfile           Imagen de la API (compila con Maven y corre con JRE)
│   ├── docker-compose.yml   MySQL para desarrollo (puerto 3307)
│   └── docker-compose.prod.yml   MySQL + API para la EC2
├── frontend/                React + Vite
│   ├── Dockerfile           Imagen Nginx con el sitio compilado
│   └── public/img/          Imágenes del carrusel, beneficios y categorías
├── docker-compose.yml       Stack completo local en un comando
├── deploy/                  Scripts para desplegar en AWS con la AWS CLI
├── docs/
│   ├── DESPLIEGUE_TERMINAL.md   Despliegue desde la terminal
│   ├── DESPLIEGUE_AWS.md    Despliegue desde la consola web
│   └── DEFENSA.md           Resumen técnico para la presentación
├── entregables/             ERS, manual, testing, APIs, guion y PPT (Word/PowerPoint)
├── presentacion/            Atajos de terminal para la presentación (p1 a p8)
└── URL_PROYECTO.txt         URLs del proyecto en la nube
```

## Usuarios de prueba

| Rol | RUT | Clave |
|-----|-----|-------|
| Ejecutivo | 11111111-1 | Ejecutivo123 |
| Cliente | 22222222-2 | Cliente123 |
| Cliente | 33333333-3 | Cliente123 |

Se crean automáticamente la primera vez que arranca la API, junto con 8 productos y algunos movimientos de ejemplo.

## Levantar en local

### Opción 1: todo con Docker (un solo comando)

```bash
docker compose up -d --build
```

- Frontend: http://localhost:3000
- API: http://localhost:8080/api/health
- Swagger: http://localhost:8080/swagger-ui.html

Para detener: `docker compose down` (agregar `-v` para borrar también la base de datos).

### Opción 2: modo desarrollo

1. Base de datos:

```bash
cd backend
docker compose up -d
```

2. API (o abrir `backend/pom.xml` en IntelliJ y ejecutar `BanquitoApplication`):

```bash
cd backend
mvn spring-boot:run
```

3. Frontend:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Abrir http://localhost:5173

## Funcionalidades

**Público:** home con carrusel automático, beneficios, categorías y footer; registro de nuevos clientes
("Hazte cliente", abre una Cuenta Vista en $0); login por RUT con validación del dígito verificador.

**Cliente:** dashboard con saldo total, tarjetas de productos y últimos movimientos; transferencias con
validación de la cuenta destino, paso de confirmación y comprobante; historial con filtros; simulador de crédito;
cambio de clave.

**Ejecutivo:** dashboard con indicadores del banco; mantenedor de clientes/usuarios (CRUD, bloqueo);
mantenedor de cuentas (apertura, cupo, bloqueo, eliminación); depósitos y retiros en caja;
listado de todas las transacciones y **reversa** de operaciones.

Al iniciar sesión el ejecutivo siempre llega a su panel; el cliente vuelve a la opción que había elegido
(por ejemplo Transferencias).

## Pruebas

```bash
cd frontend
npm test
npm run coverage
```

Backend: `cd backend && mvn test`.

## API REST

| Método | Ruta | Acceso |
|--------|------|--------|
| POST | `/api/auth/login`, `/api/auth/registro` | Público |
| GET | `/api/health` | Público |
| GET | `/api/auth/me` | Logueado |
| PUT | `/api/auth/clave` | Logueado |
| GET | `/api/cuentas/mias`, `/api/cuentas/{id}`, `/api/cuentas/destino/{numero}` | Logueado (cliente solo ve las suyas) |
| GET | `/api/transacciones/mias` | Logueado |
| POST | `/api/transacciones/transferencia` | Logueado (cliente solo desde sus cuentas) |
| GET, POST, PUT, DELETE | `/api/usuarios/**` | Ejecutivo |
| GET, POST, PUT, DELETE | `/api/cuentas` y `/api/cuentas/{id}` | Ejecutivo |
| GET | `/api/transacciones` | Ejecutivo |
| POST | `/api/transacciones/deposito`, `/retiro`, `/{id}/reversa` | Ejecutivo |
| GET | `/api/resumen` | Ejecutivo |

La documentación interactiva está en Swagger (`/swagger-ui.html`) cuando `SWAGGER_ENABLED=true`.

## Seguridad

| Riesgo | Cómo se cubre |
|--------|---------------|
| Claves legibles en la BD | Hash BCrypt. Ningún DTO devuelve la clave |
| Saltarse el login o el rol desde el front | Spring Security valida token y rol en cada endpoint. `ProtectedRoute` solo controla lo que se ve |
| Cliente consultando cuentas ajenas | El servicio compara el titular con el usuario del token y responde 404 |
| Usuario bloqueado con token vigente | El filtro JWT relee el usuario desde la BD en cada petición y rechaza a los inactivos |
| Dos transferencias simultáneas gastando el mismo saldo | Transacción de BD con `SELECT ... FOR UPDATE` sobre las cuentas, bloqueadas siempre en el mismo orden |
| Manipular saldos | El saldo no se edita por API: solo cambia con depósitos, retiros, transferencias y reversas |
| Adivinar qué RUT existe | Mensaje de error genérico y tiempo de respuesta parejo en el login |
| Errores internos visibles | `GlobalExceptionHandler` responde JSON sin stack traces ni SQL |
| Cualquier web llamando a la API | CORS con lista blanca (`CORS_ORIGINS`) |
| BD expuesta | MySQL no publica puertos en producción; solo la API lo alcanza por la red interna de Docker |
| Secretos en el código | Todo se lee de variables de entorno (`.env.prod` no se sube a GitHub) |

## Despliegue

- Desde la terminal, sin abrir la consola de AWS (recomendado): [docs/DESPLIEGUE_TERMINAL.md](docs/DESPLIEGUE_TERMINAL.md).
  Un solo comando: `bash deploy/aws-desplegar.sh`.
- Paso a paso desde la consola web: [docs/DESPLIEGUE_AWS.md](docs/DESPLIEGUE_AWS.md).
