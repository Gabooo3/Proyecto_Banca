#!/usr/bin/env bash
# Muestra el estado del despliegue. Con --log se conecta por SSH y muestra la instalacion en vivo.
# Uso:  bash deploy/aws-estado.sh          bash deploy/aws-estado.sh --log
# Si se ejecuto con "sh", se vuelve a lanzar con bash
if [ -z "${BASH_VERSION:-}" ]; then exec bash "$0" "$@"; fi
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
ESTADO="$DIR/.estado-aws"
[ -f "$ESTADO" ] || { echo "No hay despliegue registrado. Ejecuta primero: bash deploy/aws-desplegar.sh"; exit 1; }
# shellcheck source=/dev/null
source "$ESTADO"
export AWS_DEFAULT_REGION="$REGION" AWS_PAGER=""

if ! aws sts get-caller-identity >/dev/null 2>&1; then
  echo "Credenciales vencidas: copia de nuevo 'AWS CLI' desde AWS Details a ~/.aws/credentials."
  exit 1
fi

# Tu IP puede cambiar entre sesiones: se vuelve a autorizar para SSH
MI_IP="$(curl -fs https://checkip.amazonaws.com | tr -d '[:space:]')"
aws ec2 authorize-security-group-ingress --group-id "$SG_ID" --protocol tcp --port 22 \
  --cidr "$MI_IP/32" >/dev/null 2>&1 || true

EC2="$(aws ec2 describe-instances --instance-ids "$INSTANCE_ID" \
  --query 'Reservations[0].Instances[0].State.Name' --output text 2>/dev/null || echo "no encontrada")"
if [ "$EC2" = "stopped" ]; then
  echo "La EC2 estaba apagada (pasa al terminar la sesion del Lab). Encendiendo..."
  aws ec2 start-instances --instance-ids "$INSTANCE_ID" >/dev/null
  aws ec2 wait instance-running --instance-ids "$INSTANCE_ID"
  echo "Encendida. Los contenedores tardan 1 a 2 minutos en responder."
  EC2="running"
fi
if curl -fs -m 5 "http://$ELASTIC_IP/api/health" >/dev/null 2>&1; then API="responde"; else API="no responde"; fi
if curl -fs -m 5 "$FRONT_URL" 2>/dev/null | grep -q '<div id="root">'; then FRONT="publicado"; else FRONT="no publicado"; fi

cat <<INFO
EC2       $INSTANCE_ID ($EC2)
API       http://$ELASTIC_IP/api/health ($API)
Frontend  $FRONT_URL ($FRONT)
SSH       ssh -i $KEY_FILE ec2-user@$ELASTIC_IP
INFO

if [ "${1:-}" = "--log" ]; then
  echo
  echo "Log de instalacion (Ctrl+C para salir):"
  ssh -i "$KEY_FILE" -o StrictHostKeyChecking=accept-new "ec2-user@$ELASTIC_IP" \
    "sudo tail -n 80 -f /var/log/banquito-deploy.log"
fi
