# Despliegue de Banquito en AWS (Learner Lab)

> Si tu PC no puede con la consola web, usa [DESPLIEGUE_TERMINAL.md](DESPLIEGUE_TERMINAL.md):
> hace todo esto con un solo comando desde la terminal.

Arquitectura final:

```
Navegador ──> S3 (sitio estático)          http://BUCKET.s3-website-us-east-1.amazonaws.com
   │             React compilado (dist/)
   │
   └────────> EC2 + Elastic IP, puerto 80   http://ELASTIC_IP/api
                 Docker Compose
                 ├── api    (Spring Boot, imagen banquito-api)
                 └── mysql  (MySQL 8.4, volumen persistente, NO expuesto a internet)
```

El orden importa: primero se necesita la **IP** del backend (para compilar el front) y la **URL del bucket**
(para el CORS del backend).

| Paso | Dónde | Qué se obtiene |
|------|-------|----------------|
| 1 | Consola AWS | Instancia EC2 + Elastic IP |
| 2 | Consola AWS | Bucket S3 con hosting estático (URL del sitio) |
| 3 | SSH en EC2 | Backend + MySQL corriendo con Docker |
| 4 | Tu PC | Frontend compilado y subido a S3 |
| 5 | Navegador | Prueba final y `URL_PROYECTO.txt` |

---

## 0. Iniciar el laboratorio

1. Entrar a AWS Academy > curso > **Modules** > **Launch AWS Academy Learner Lab**.
2. Presionar **Start Lab** y esperar a que el círculo quede **verde**.
3. Clic en **AWS** (abre la consola). Verificar arriba a la derecha que la región sea **N. Virginia (us-east-1)**.
4. En **AWS Details** descargar la llave **PEM** (`labsuser.pem`). Se usa para entrar por SSH.

> La sesión del lab dura 4 horas. Al terminar, la EC2 se **detiene** sola y vuelve a encender cuando
> presionas Start Lab otra vez. Los contenedores se reinician solos (`restart: unless-stopped`) y los datos
> de MySQL se conservan en el volumen.

---

## 1. Crear la instancia EC2

Consola > **EC2** > **Launch instance**:

| Campo | Valor |
|-------|-------|
| Name | `banquito-backend` |
| AMI | **Amazon Linux 2023** (64-bit x86) |
| Instance type | **t3.medium** (recomendado) o t3.small. Con t3.micro la compilación de Maven se queda sin memoria |
| Key pair | **vockey** |
| Network settings > Edit | Crear security group `banquito-sg` |
| Regla 1 | SSH, puerto 22, Source: **My IP** |
| Regla 2 | HTTP, puerto 80, Source: **Anywhere (0.0.0.0/0)** |
| Storage | 20 GiB gp3 |

**No** abrir el puerto 3306: MySQL solo se habla con la API dentro de la red de Docker.

Presionar **Launch instance**.

### Elastic IP (IP fija)

Sin Elastic IP la IP pública cambia cada vez que el lab se reinicia y el frontend quedaría apuntando a una IP vieja.

1. EC2 > **Elastic IPs** > **Allocate Elastic IP address** > Allocate.
2. Seleccionarla > **Actions** > **Associate Elastic IP address** > elegir la instancia `banquito-backend` > Associate.
3. Anotar la IP. En esta guía la llamamos `ELASTIC_IP`.

---

## 2. Crear el bucket S3 para el frontend

Consola > **S3** > **Create bucket**:

1. Bucket name: único en todo AWS, por ejemplo `banquito-front-tunombre`. Región us-east-1.
2. **Desmarcar** "Block all public access" y marcar la casilla de confirmación.
3. Create bucket.

Dentro del bucket:

1. Pestaña **Properties** > **Static website hosting** > Edit > **Enable**.
   - Index document: `index.html`
   - Error document: `index.html` (necesario para que React Router funcione al recargar una ruta como `/panel/cuentas`)
   - Save. Al final de la sección aparece la **Bucket website endpoint**:
     `http://banquito-front-tunombre.s3-website-us-east-1.amazonaws.com` (anotarla, es `URL_FRONT`).
2. Pestaña **Permissions** > **Bucket policy** > Edit, pegar (cambiando el nombre del bucket):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "LecturaPublica",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::banquito-front-tunombre/*"
    }
  ]
}
```

---

## 3. Backend en la EC2

### 3.1 Conectarse

Opción A, desde la consola: EC2 > seleccionar la instancia > **Connect** > **EC2 Instance Connect** > Connect.

Opción B, desde Linux Mint (en la carpeta donde quedó la llave):

```bash
chmod 400 labsuser.pem
```

```bash
ssh -i labsuser.pem ec2-user@ELASTIC_IP
```

### 3.2 Instalar Docker, Docker Compose y Git (solo la primera vez)

```bash
sudo dnf update -y
sudo dnf install -y docker git
sudo systemctl enable --now docker
sudo usermod -aG docker ec2-user
```

Plugin de Docker Compose:

```bash
sudo mkdir -p /usr/local/lib/docker/cli-plugins
sudo curl -SL https://github.com/docker/compose/releases/latest/download/docker-compose-linux-x86_64 -o /usr/local/lib/docker/cli-plugins/docker-compose
sudo chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
```

Memoria de intercambio (swap) de 2 GB, evita que Maven se caiga por falta de RAM:

```bash
sudo dd if=/dev/zero of=/swapfile bs=1M count=2048
sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile swap swap defaults 0 0' | sudo tee -a /etc/fstab
```

Cerrar la sesión SSH (`exit`) y volver a entrar, para que el usuario quede en el grupo `docker`. Verificar:

```bash
docker --version && docker compose version
```

### 3.3 Descargar el proyecto y configurar variables

```bash
git clone https://github.com/Gabooo3/Proyecto_Banca.git
cd Proyecto_Banca/backend
cp .env.prod.example .env.prod
```

Generar un secreto para el JWT y copiarlo:

```bash
openssl rand -base64 48
```

Editar el archivo:

```bash
nano .env.prod
```

Completar:

```
DB_PASSWORD=una_clave_larga_sin_signo_peso
MYSQL_ROOT_PASSWORD=otra_clave_larga_distinta
JWT_SECRET=el_texto_que_genero_openssl
CORS_ORIGINS=http://banquito-front-tunombre.s3-website-us-east-1.amazonaws.com
EJECUTIVO_PASSWORD=Ejecutivo123
CLIENTE_PASSWORD=Cliente123
SWAGGER_ENABLED=false
```

- `CORS_ORIGINS` es la `URL_FRONT` del paso 2, **sin** `/` al final.
- Si se quiere mostrar Swagger en la presentación, dejar `SWAGGER_ENABLED=true`.

Guardar con `Ctrl+O`, `Enter`, y salir con `Ctrl+X`.

### 3.4 Construir la imagen y levantar

```bash
docker build -t banquito-api .
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d
```

La primera compilación tarda unos minutos. Revisar que ambos contenedores estén arriba y ver el log:

```bash
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f api
```

Cuando aparezca `Started BanquitoApplication` salir del log con `Ctrl+C` (los contenedores siguen corriendo).

Probar desde el navegador o desde tu PC:

```bash
curl http://ELASTIC_IP/api/health
```

Debe responder `{"status":"ok"}`.

---

## 4. Frontend: compilar y subir a S3 (desde tu PC)

En tu PC, dentro del proyecto:

```bash
cd frontend
cp .env.production.example .env.production
nano .env.production
```

Dejar:

```
VITE_API_URL=http://ELASTIC_IP/api
VITE_MOSTRAR_DEMO=true
```

Compilar:

```bash
npm install
npm run build
```

Se genera la carpeta `frontend/dist/`.

Subir a S3: consola > S3 > el bucket > **Upload** > arrastrar **el contenido** de `dist/`
(el archivo `index.html`, `favicon.svg` y las carpetas `assets` e `img`, no la carpeta `dist` en sí) > Upload.

Abrir la `URL_FRONT` en el navegador.

---

## 5. Prueba final

1. Abrir `URL_FRONT`: se ve el home con el carrusel.
2. Clic en **Transferencias**: pide login. Entrar con `22222222-2 / Cliente123` y hacer una transferencia a `0098-7654-3210`.
3. Cerrar sesión y entrar con `11111111-1 / Ejecutivo123`: ver la transferencia en **Transacciones** y reversarla.
4. Recargar la página estando en `/panel/cuentas`: debe seguir funcionando (gracias al Error document = index.html).
5. Completar `URL_PROYECTO.txt` en la raíz del repositorio con las dos URLs.

---

## Actualizar después de un cambio

Backend (en la EC2):

```bash
cd ~/Proyecto_Banca && git pull
cd backend
docker build -t banquito-api .
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d
```

Frontend (en tu PC): `npm run build` y volver a subir el contenido de `dist/` al bucket (reemplazar archivos).

---

## Problemas comunes

| Síntoma | Causa y solución |
|---------|------------------|
| El front muestra "No se pudo conectar con el servidor" | La API no está arriba o `VITE_API_URL` tiene otra IP. Probar `curl http://ELASTIC_IP/api/health`. Si cambiaste la IP, recompilar el front y volver a subirlo |
| Error de CORS en la consola del navegador (F12) | `CORS_ORIGINS` en `.env.prod` no es exactamente la URL del bucket (revisar `http`, sin `/` final). Corregir y ejecutar de nuevo el `up -d` |
| 403 Forbidden al abrir el bucket | Falta la bucket policy o no se desmarcó "Block all public access" |
| 404 al recargar `/panel/...` | Falta Error document = `index.html` en Static website hosting |
| El build de Maven se corta o la EC2 se congela | Instancia muy chica. Usar t3.small/t3.medium y crear el swap del paso 3.2 |
| `permission denied ... docker.sock` | Falta cerrar y abrir la sesión SSH después del `usermod` |
| Cambié las claves de `EJECUTIVO_PASSWORD` y no funcionan | Los usuarios de prueba se crean solo la primera vez. Para reiniciar la BD desde cero: `docker compose -f docker-compose.prod.yml down -v` y volver a levantar (borra todos los datos) |
| Tras reiniciar el lab la página no carga | Esperar 1 a 2 minutos a que la EC2 y los contenedores arranquen |
