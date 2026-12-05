# Despliegue en AWS desde la terminal (sin la consola web)

Pensado para PCs con pocos recursos: no se abre la consola de AWS ni se compila nada en el PC.
Los scripts de `deploy/` crean la infraestructura con la AWS CLI, y la EC2 se instala sola:
compila la API, levanta MySQL, compila el frontend y lo sube a S3.

Lo único que se hace en el navegador es abrir la página del **Learner Lab** para presionar
**Start Lab** y copiar las credenciales. Es una página liviana, no la consola de AWS.

Resultado: la misma arquitectura de `DESPLIEGUE_AWS.md` (EC2 + Elastic IP para la API y MySQL, S3 para el frontend).

---

## 1. Preparar el PC (solo una vez)

En la terminal de Linux Mint:

```bash
sudo apt update && sudo apt install -y git curl unzip
```

Instalar la AWS CLI v2:

```bash
cd /tmp && curl -fsSL "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o awscliv2.zip && unzip -q awscliv2.zip && sudo ./aws/install && cd ~
```

Verificar:

```bash
aws --version
```

Descargar el proyecto:

```bash
git clone -b eva3-fullstack https://github.com/Gabooo3/Proyecto_Banca.git ~/Proyecto_Banca
```

---

## 2. Credenciales del Learner Lab (en cada sesión)

Las credenciales del Learner Lab **cambian cada vez que inicias el lab** y duran lo que dura la sesión (4 horas).
Hay que copiarlas de nuevo cada vez que vayas a usar los scripts.

1. Abrir AWS Academy > curso > Modules > **Launch AWS Academy Learner Lab**.
2. Presionar **Start Lab** y esperar el círculo **verde**. No hace falta hacer clic en "AWS".
3. Presionar **AWS Details** > junto a "AWS CLI" presionar **Show**. Aparece un bloque como este:

```
[default]
aws_access_key_id=ASIA...
aws_secret_access_key=...
aws_session_token=...
```

4. En la terminal, abrir el archivo de credenciales:

```bash
mkdir -p ~/.aws && nano ~/.aws/credentials
```

5. Borrar lo que haya, pegar el bloque completo (en la terminal se pega con `Ctrl+Shift+V`), guardar con
   `Ctrl+O`, `Enter`, y salir con `Ctrl+X`.

6. Probar:

```bash
aws sts get-caller-identity
```

Si muestra un JSON con `Account`, las credenciales están bien.

---

## 3. Desplegar (la primera vez)

```bash
cd ~/Proyecto_Banca
bash deploy/aws-desplegar.sh
```

El script muestra cada paso:

1. Crea la llave SSH `deploy/banquito-key.pem` (queda en tu PC, no se sube a GitHub).
2. Crea el firewall: puerto 80 abierto y puerto 22 solo para tu IP.
3. Crea el bucket `banquito-front-<numero de cuenta>` con hosting estático.
4. Reserva una Elastic IP.
5. Lanza una EC2 t3.medium con Amazon Linux 2023, que al encender se instala sola.
6. Espera hasta que la API y el frontend respondan (entre 8 y 15 minutos) y muestra las URLs.

Al final escribe las URLs en `URL_PROYECTO.txt`, el archivo que pide el profesor.

Para ver la instalación en vivo, en **otra** terminal:

```bash
cd ~/Proyecto_Banca && bash deploy/aws-estado.sh --log
```

---

## 4. Las siguientes sesiones

Cuando termina la sesión del lab, AWS apaga la EC2. La IP, el bucket y los datos de MySQL se conservan.

1. Start Lab y copiar las credenciales nuevas (paso 2).
2. Ejecutar:

```bash
cd ~/Proyecto_Banca && bash deploy/aws-estado.sh
```

Si la EC2 estaba apagada, el script la enciende. En 1 a 2 minutos la página vuelve a funcionar.

**El día de la presentación** haz esto unos 10 minutos antes de presentar.

---

## 5. Publicar cambios del código

Después de subir cambios a GitHub (a la rama que se desplegó):

```bash
cd ~/Proyecto_Banca && bash deploy/aws-actualizar.sh
```

Se conecta por SSH a la EC2, hace `git pull`, recompila la API y vuelve a subir el frontend.

---

## 6. Conectarse a la EC2 por SSH

```bash
cd ~/Proyecto_Banca && bash deploy/aws-estado.sh
```

La última línea muestra el comando `ssh -i ... ec2-user@IP`. Dentro de la EC2 sirven:

```bash
cd ~/Proyecto_Banca/backend
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs --tail 100 api
```

---

## 7. Mostrar el despliegue en la presentación

Sin abrir la consola web también se puede mostrar que todo corre en AWS:

```bash
aws ec2 describe-instances --filters Name=tag:Name,Values=banquito-backend --query 'Reservations[].Instances[].[InstanceId,InstanceType,State.Name,PublicIpAddress]' --output table
```

```bash
aws s3 ls s3://$(grep ^BUCKET= deploy/.estado-aws | cut -d= -f2)
```

Y por SSH, `docker compose -f docker-compose.prod.yml ps` muestra los contenedores de la API y de MySQL.

---

## 8. Borrar todo (cuando ya no se necesite)

```bash
cd ~/Proyecto_Banca && bash deploy/aws-eliminar.sh
```

Pide escribir `ELIMINAR` para confirmar. Borra la EC2 (y la base de datos), la IP, el bucket, el firewall y la llave.

---

## Problemas comunes

| Mensaje o síntoma | Solución |
|-------------------|----------|
| `Credenciales invalidas o vencidas` | La sesión del lab terminó o cambió. Repetir el paso 2 |
| `Value (LabInstanceProfile) for parameter iamInstanceProfile.name is invalid` | El lab no tiene ese perfil. Avísame y lo cambiamos para subir el frontend desde el PC |
| Error al crear la EC2 por el tipo de instancia | Probar una más chica: `TIPO=t3.small bash deploy/aws-desplegar.sh` |
| `AccessDenied` en `put-bucket-policy` | La cuenta bloquea buckets públicos. Avísame con el mensaje completo |
| `ssh: connect to host ... Connection timed out` | Cambió tu IP pública. Ejecutar `bash deploy/aws-estado.sh`, que la vuelve a autorizar |
| El script terminó por tiempo pero sin error claro | Ver el log: `bash deploy/aws-estado.sh --log` |
| La página carga pero dice "No se pudo conectar con el servidor" | La API aún está arrancando o la EC2 se apagó: `bash deploy/aws-estado.sh` |

Las llaves (`deploy/banquito-key.pem`) y el archivo de estado (`deploy/.estado-aws`) quedan solo en tu PC.
No los borres: los scripts los necesitan para conectarse y administrar el despliegue.
