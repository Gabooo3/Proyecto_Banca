#!/usr/bin/env bash
# Borra TODO lo que creo aws-desplegar.sh (EC2, Elastic IP, bucket, firewall y llave).
# Usar solo cuando ya no se necesite el despliegue (por ejemplo, despues de la evaluacion).
# Si se ejecuto con "sh", se vuelve a lanzar con bash
if [ -z "${BASH_VERSION:-}" ]; then exec bash "$0" "$@"; fi
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
ESTADO="$DIR/.estado-aws"
[ -f "$ESTADO" ] || { echo "No hay despliegue registrado."; exit 0; }
# shellcheck source=/dev/null
source "$ESTADO"
export AWS_DEFAULT_REGION="$REGION" AWS_PAGER=""

read -r -p "Se eliminara la EC2 $INSTANCE_ID, la IP $ELASTIC_IP y el bucket $BUCKET con todos sus datos. Escribe ELIMINAR para continuar: " RESP
[ "$RESP" = "ELIMINAR" ] || { echo "Cancelado."; exit 0; }

if [ -n "$INSTANCE_ID" ]; then
  aws ec2 terminate-instances --instance-ids "$INSTANCE_ID" >/dev/null || true
  echo "Esperando que la EC2 termine (1 a 3 minutos, no lo canceles)..."
  aws ec2 wait instance-terminated --instance-ids "$INSTANCE_ID" || true
fi
[ -n "$ALLOC_ID" ] && { aws ec2 release-address --allocation-id "$ALLOC_ID" || true; }
aws s3 rb "s3://$BUCKET" --force >/dev/null 2>&1 || true
[ -n "$SG_ID" ] && { aws ec2 delete-security-group --group-id "$SG_ID" || true; }
aws ec2 delete-key-pair --key-name banquito-key || true
rm -f "$KEY_FILE" "$ESTADO"
echo "Recursos eliminados."
