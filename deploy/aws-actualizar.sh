#!/usr/bin/env bash
# Publica la ultima version de la rama en la EC2: git pull, recompila la API y vuelve a subir el frontend.
# Uso:  bash deploy/aws-actualizar.sh
# Si se ejecuto con "sh", se vuelve a lanzar con bash
if [ -z "${BASH_VERSION:-}" ]; then exec bash "$0" "$@"; fi
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
ESTADO="$DIR/.estado-aws"
[ -f "$ESTADO" ] || { echo "No hay despliegue registrado. Ejecuta primero: bash deploy/aws-desplegar.sh"; exit 1; }
# shellcheck source=/dev/null
source "$ESTADO"
export AWS_DEFAULT_REGION="$REGION" AWS_PAGER=""

MI_IP="$(curl -fs https://checkip.amazonaws.com | tr -d '[:space:]')"
aws ec2 authorize-security-group-ingress --group-id "$SG_ID" --protocol tcp --port 22 \
  --cidr "$MI_IP/32" >/dev/null 2>&1 || true

ssh -i "$KEY_FILE" -o StrictHostKeyChecking=accept-new "ec2-user@$ELASTIC_IP" \
  "cd ~/Proyecto_Banca && git pull --ff-only && sudo bash deploy/ec2-instalar.sh"
