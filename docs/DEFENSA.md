# Resumen técnico para la presentación

Guía corta para responder las preguntas del profesor. Cada sección apunta al archivo donde está el código.

## Arquitectura en una frase

El navegador descarga el frontend React desde **S3**; ese JavaScript llama por HTTP a la **API Spring Boot**
que corre en un contenedor Docker en **EC2**; la API guarda los datos en **MySQL**, otro contenedor en la misma
EC2 que no está expuesto a internet.

## Flujo de una petición protegida (ejemplo: transferir)

1. `frontend/src/pages/panel/Transferir.tsx` llama a `transaccionesApi.transferir(...)`.
2. `frontend/src/api.ts` agrega el header `Authorization: Bearer <token>` (el token está en `localStorage`).
3. En el backend, `security/JwtAuthFilter.java` valida la firma del token, busca al usuario en la BD y lo deja
   autenticado con su rol (`ROLE_CLIENTE` o `ROLE_EJECUTIVO`).
4. `config/SecurityConfig.java` decide si ese rol puede usar la ruta.
5. `controller/TransaccionController.java` recibe el JSON, `@Valid` aplica las validaciones del DTO.
6. `service/TransaccionService.java` bloquea las dos cuentas (`SELECT ... FOR UPDATE`), revisa que la cuenta de
   origen sea del cliente, que estén activas y que haya saldo, mueve el dinero y guarda la transacción.
   Todo dentro de `@Transactional`: si algo falla, no se aplica nada.
7. Responde un DTO (`TransaccionResponse`), nunca la entidad directamente.

## Preguntas probables

**¿Qué es un JWT y por qué lo usan?**
Un token firmado por el servidor con el id y el rol del usuario. La API no guarda sesiones (es *stateless*):
cada petición trae el token y el servidor verifica la firma con su clave secreta (`JWT_SECRET`). Expira a los 60 minutos.

**¿Dónde se valida el rol, en el front o en el back?**
En los dos, pero la seguridad real es el backend (`SecurityConfig` y los servicios). `ProtectedRoute.tsx` en React
solo oculta pantallas; si alguien edita el `localStorage` igual recibe 403 de la API.

**¿Por qué el saldo es `Long` y no `double`?**
El peso chileno no tiene decimales y `double` tiene errores de redondeo. Con enteros los montos son exactos.

**¿Qué pasa si dos personas transfieren desde la misma cuenta al mismo tiempo?**
`CuentaRepository.findByIdParaActualizar` usa `@Lock(PESSIMISTIC_WRITE)`, que genera `SELECT ... FOR UPDATE`.
La segunda transacción espera a que termine la primera y ve el saldo ya descontado. Las cuentas se bloquean
siempre en orden de id para evitar *deadlocks*.

**¿Cómo funciona la reversa?**
`TransaccionService.reversar`: devuelve el dinero al origen y lo descuenta del destino, y marca la transacción
original como `REVERSADA` (no se borra, queda la auditoría de quién y cuándo la reversó).

**¿Cómo se guardan las claves?**
Con BCrypt (`PasswordEncoder` en `SecurityConfig`). Es un hash con *salt*: no se puede revertir y dos claves
iguales generan hashes distintos.

**¿Qué hace `@Transactional`?**
Abre una transacción de base de datos: o se confirman todos los cambios (commit) o ninguno (rollback).

**¿Qué es un DTO y por qué no devolver la entidad?**
Un objeto solo con los datos que se quieren exponer. Evita filtrar campos sensibles (la clave) y desacopla la API
de las tablas. Están en `backend/src/main/java/cl/duoc/banquito/dto`.

**¿Qué es CORS?**
Una regla del navegador: una página solo puede llamar a otro dominio si ese servidor lo autoriza. La API autoriza
únicamente la URL del bucket S3 (`CORS_ORIGINS`).

**¿Para qué sirve Docker aquí?**
Empaqueta la API con su Java exacto y levanta MySQL sin instalarlo. El `Dockerfile` tiene dos etapas: una con Maven
que compila el `.jar` y otra liviana solo con el JRE que lo ejecuta (con un usuario sin privilegios).
`docker-compose.prod.yml` levanta los dos contenedores, espera a que MySQL esté sano (*healthcheck*) y guarda los
datos en un volumen.

**¿Por qué una Elastic IP?**
La IP pública de una EC2 cambia al reiniciar. El frontend tiene la URL de la API fija al compilar
(`VITE_API_URL`), así que necesita una IP que no cambie.

**¿Por qué S3 usa `index.html` como documento de error?**
Las rutas como `/panel/cuentas` no existen como archivos: las resuelve React Router en el navegador. Si S3 no
encuentra el archivo, devuelve `index.html` y React muestra la pantalla correcta.

**¿Qué hooks de React usan?**
`useState` (estado de formularios y pantallas), `useEffect` (cargar datos al abrir, autoplay del carrusel),
`useMemo` (filtros de tablas), `useContext` a través de `useAuth()` (sesión compartida en toda la app) y un hook
propio `useFetch` (`frontend/src/hooks/useFetch.ts`).

**¿Cómo se valida el RUT?**
Con el algoritmo módulo 11 del dígito verificador, igual en el front (`utils.ts`, para avisar al usuario antes de
enviar) y en el back (`util/Rut.java`, que es la validación que manda). Tiene un test unitario: `RutTest.java`.

## Modelo de datos

```
usuarios (id, rut UNIQUE, nombre, email UNIQUE, password, rol, activo, creado_en)
   1 ──< cuentas (id, numero UNIQUE, tipo, saldo, cupo, activa, titular_id FK, creada_en)
                    1 ──< transacciones (id, tipo, estado, monto, descripcion,
                                         cuenta_origen_id FK, cuenta_destino_id FK,
                                         realizada_por_id FK, fecha, reversada_por_id FK, fecha_reversa)
```

- DEPOSITO: solo cuenta destino. RETIRO: solo cuenta origen. TRANSFERENCIA: ambas.
- Las tablas las crea JPA/Hibernate a partir de las entidades (`ddl-auto: update`).
