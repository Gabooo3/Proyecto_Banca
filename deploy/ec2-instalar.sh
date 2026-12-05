#!/bin/bash
# Se ejecuta DENTRO de la EC2 como root. Lo lanza el user-data en el primer arranque
# y deploy/aws-actualizar.sh cada vez que se quiere publicar una nueva version.
# Se puede ejecutar varias veces sin romper nada.
# Si se ejecuto con "sh", se vuelve a lanzar con bash
if [ -z "${BASH_VERSION:-}" ]; then exec bash "$0" "$@"; fi
set -euo pipefail

# ELASTIC_IP, BUCKET, REGION, FRONT_URL y REPO_DIR los escribe aws-desplegar.sh en el user-data
if [ ! -f /etc/banquito.env ]; then
  echo "Este script corre solo DENTRO de la EC2. En tu PC usa: bash deploy/aws-desplegar.sh"
  exit 1
fi
# shellcheck source=/dev/null
source /etc/banquito.env

log() { echo "[$(date '+%H:%M:%S')] $*"; }

log "1/6 Paquetes del sistema"
if ! command -v docker >/dev/null 2>&1; then
  dnf install -y docker git
fi
systemctl enable --now docker
usermod -aG docker ec2-user

if ! docker compose version >/dev/null 2>&1; then
  mkdir -p /usr/local/lib/docker/cli-plugins
  curl -fsSL "https://github.com/docker/compose/releases/latest/download/docker-compose-linux-$(uname -m)" \
    -o /usr/local/lib/docker/cli-plugins/docker-compose
  chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
fi

log "2/6 Memoria de intercambio (swap) de 2 GB"
if ! swapon --show | grep -q /swapfile; then
  dd if=/dev/zero of=/swapfile bs=1M count=2048 status=none
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
  swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile swap swap defaults 0 0' >> /etc/fstab
fi

log "3/6 Imagenes base (desde el mirror de AWS para evitar el limite de descargas de Docker Hub)"
for img in mysql:8.4 maven:3.9-eclipse-temurin-21 eclipse-temurin:21-jre-alpine node:22-alpine; do
  if docker pull -q "public.ecr.aws/docker/library/$img" >/dev/null 2>&1; then
    docker tag "public.ecr.aws/docker/library/$img" "$img"
  else
    docker pull -q "$img" >/dev/null || true
  fi
done

log "4/6 Backend: variables de produccion"
cd "$REPO_DIR/backend"
if [ ! -f .env.prod ]; then
  # Las claves se generan aqui mismo: nunca salen de la EC2
  cat > .env.prod <<EOF
DB_NAME=banquito
DB_USER=banquito
DB_PASSWORD=$(openssl rand -hex 24)
MYSQL_ROOT_PASSWORD=$(openssl rand -hex 24)
JWT_SECRET=$(openssl rand -hex 48)
CORS_ORIGINS=$FRONT_URL
EJECUTIVO_PASSWORD=Ejecutivo123
CLIENTE_PASSWORD=Cliente123
SWAGGER_ENABLED=true
EOF
  chmod 600 .env.prod
  chown ec2-user:ec2-user .env.prod
fi
sed -i "s|^CORS_ORIGINS=.*|CORS_ORIGINS=$FRONT_URL|" .env.prod

log "5/6 Backend: compilar imagen y levantar MySQL + API"
docker build -q -t banquito-api .
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d

log "6/6 Frontend: compilar con VITE_API_URL=http://$ELASTIC_IP/api y subir a s3://$BUCKET"
docker run --rm -v "$REPO_DIR/frontend:/app" -w /app \
  -e VITE_API_URL="http://$ELASTIC_IP/api" -e VITE_MOSTRAR_DEMO=true \
  node:22-alpine sh -c "npm ci --no-audit --no-fund && npm run build"
aws s3 sync "$REPO_DIR/frontend/dist" "s3://$BUCKET" --delete --region "$REGION"

log "Esperando que la API responda..."
for _ in $(seq 1 60); do
  if curl -fs http://localhost/api/health >/dev/null; then
    log "LISTO. Frontend: $FRONT_URL  API: http://$ELASTIC_IP/api/health"
    exit 0
  fi
  sleep 5
done
log "ERROR: la API no respondio en 5 minutos. Revisa: docker compose -f $REPO_DIR/backend/docker-compose.prod.yml logs api"
exit 1
