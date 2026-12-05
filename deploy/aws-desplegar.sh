#!/usr/bin/env bash
# Despliegue completo de Banquito en AWS Learner Lab desde la terminal (sin usar la consola web).
# Crea: llave SSH, security group, Elastic IP, bucket S3 con hosting estatico y una EC2
# que se instala sola (Docker + MySQL + API) y publica el frontend en el bucket.
#
# Uso (desde la raiz del repositorio):   bash deploy/aws-desplegar.sh
# Variables opcionales: RAMA=main TIPO=t3.small bash deploy/aws-desplegar.sh
# Si se ejecuto con "sh", se vuelve a lanzar con bash
if [ -z "${BASH_VERSION:-}" ]; then exec bash "$0" "$@"; fi
set -euo pipefail

REGION="${REGION:-us-east-1}"
RAMA="${RAMA:-eva3-fullstack}"
TIPO="${TIPO:-t3.medium}"
REPO_URL="https://github.com/Gabooo3/Proyecto_Banca.git"
NOMBRE="banquito"

DIR="$(cd "$(dirname "$0")" && pwd)"
RAIZ="$(dirname "$DIR")"
ESTADO="$DIR/.estado-aws"
KEY_NAME="$NOMBRE-key"
KEY_FILE="$DIR/$KEY_NAME.pem"

export AWS_DEFAULT_REGION="$REGION"
export AWS_PAGER=""

paso() { printf '\n==> %s\n' "$*"; }
falla() { printf '\nERROR: %s\n' "$*" >&2; exit 1; }

command -v aws >/dev/null || falla "No esta instalada la AWS CLI. Revisa docs/DESPLIEGUE_TERMINAL.md, paso 1."
command -v curl >/dev/null || falla "Falta curl: sudo apt install -y curl"

paso "Verificando credenciales del Learner Lab"
CUENTA="$(aws sts get-caller-identity --query Account --output text 2>/dev/null)" \
  || falla "Credenciales invalidas o vencidas. Copia de nuevo 'AWS CLI' desde AWS Details a ~/.aws/credentials."
echo "Cuenta AWS: $CUENTA  Region: $REGION  Rama: $RAMA"

INSTANCE_ID=""
ALLOC_ID=""
# shellcheck source=/dev/null
[ -f "$ESTADO" ] && source "$ESTADO"

BUCKET="$NOMBRE-front-$CUENTA"
FRONT_URL="http://$BUCKET.s3-website-$REGION.amazonaws.com"

guardar_estado() {
  cat > "$ESTADO" <<EOF
REGION=$REGION
INSTANCE_ID=$INSTANCE_ID
ALLOC_ID=$ALLOC_ID
BUCKET=$BUCKET
FRONT_URL=$FRONT_URL
ELASTIC_IP=${ELASTIC_IP:-}
SG_ID=${SG_ID:-}
KEY_FILE=$KEY_FILE
EOF
}

# --- Instancia previa ------------------------------------------------------------
if [ -n "$INSTANCE_ID" ]; then
  ESTADO_EC2="$(aws ec2 describe-instances --instance-ids "$INSTANCE_ID" \
    --query 'Reservations[0].Instances[0].State.Name' --output text 2>/dev/null || echo terminated)"
  if [ "$ESTADO_EC2" != "terminated" ] && [ "$ESTADO_EC2" != "shutting-down" ]; then
    echo
    echo "Ya existe una EC2 de Banquito ($INSTANCE_ID, estado: $ESTADO_EC2)."
    echo "Para publicar cambios usa:    bash deploy/aws-actualizar.sh"
    echo "Para ver el estado usa:       bash deploy/aws-estado.sh"
    exit 0
  fi
  INSTANCE_ID=""
fi

# --- Imagen Amazon Linux 2023 -------------------------------------------------------
paso "Buscando la imagen de Amazon Linux 2023"
AMI="$(aws ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 \
  --query Parameter.Value --output text 2>/dev/null || true)"
if [ -z "$AMI" ] || [ "$AMI" = "None" ]; then
  AMI="$(aws ec2 describe-images --owners amazon \
    --filters "Name=name,Values=al2023-ami-2023*-kernel-*-x86_64" "Name=state,Values=available" \
    --query 'sort_by(Images,&CreationDate)[-1].ImageId' --output text)"
fi
echo "AMI: $AMI"

# --- Llave SSH -----------------------------------------------------------------------
paso "Llave SSH ($KEY_FILE)"
if aws ec2 describe-key-pairs --key-names "$KEY_NAME" >/dev/null 2>&1; then
  if [ ! -f "$KEY_FILE" ]; then
    echo "La llave existe en AWS pero no en este PC: se reemplaza por una nueva."
    aws ec2 delete-key-pair --key-name "$KEY_NAME"
  fi
fi
if [ ! -f "$KEY_FILE" ]; then
  aws ec2 create-key-pair --key-name "$KEY_NAME" --query KeyMaterial --output text > "$KEY_FILE"
  chmod 400 "$KEY_FILE"
fi
echo "OK"

# --- Security group ------------------------------------------------------------------
paso "Firewall (security group): puerto 80 publico y 22 solo para tu IP"
VPC_ID="$(aws ec2 describe-vpcs --filters Name=isDefault,Values=true --query 'Vpcs[0].VpcId' --output text)"
SG_ID="$(aws ec2 describe-security-groups --filters "Name=group-name,Values=$NOMBRE-sg" "Name=vpc-id,Values=$VPC_ID" \
  --query 'SecurityGroups[0].GroupId' --output text)"
if [ "$SG_ID" = "None" ]; then
  SG_ID="$(aws ec2 create-security-group --group-name "$NOMBRE-sg" --description "Banquito API" \
    --vpc-id "$VPC_ID" --query GroupId --output text)"
  aws ec2 authorize-security-group-ingress --group-id "$SG_ID" --protocol tcp --port 80 --cidr 0.0.0.0/0 >/dev/null
fi
MI_IP="$(curl -fs https://checkip.amazonaws.com | tr -d '[:space:]')"
aws ec2 authorize-security-group-ingress --group-id "$SG_ID" --protocol tcp --port 22 \
  --cidr "$MI_IP/32" >/dev/null 2>&1 || true
echo "Security group: $SG_ID (SSH permitido desde $MI_IP)"

# --- Bucket S3 -----------------------------------------------------------------------
paso "Bucket S3 para el frontend: $BUCKET"
if ! aws s3api head-bucket --bucket "$BUCKET" >/dev/null 2>&1; then
  if [ "$REGION" = "us-east-1" ]; then
    aws s3api create-bucket --bucket "$BUCKET" >/dev/null
  else
    aws s3api create-bucket --bucket "$BUCKET" \
      --create-bucket-configuration "LocationConstraint=$REGION" >/dev/null
  fi
fi
aws s3api put-public-access-block --bucket "$BUCKET" --public-access-block-configuration \
  "BlockPublicAcls=false,IgnorePublicAcls=false,BlockPublicPolicy=false,RestrictPublicBuckets=false"
# Documento de error = index.html para que React Router resuelva rutas como /panel/cuentas al recargar
aws s3api put-bucket-website --bucket "$BUCKET" --website-configuration \
  '{"IndexDocument":{"Suffix":"index.html"},"ErrorDocument":{"Key":"index.html"}}'
aws s3api put-bucket-policy --bucket "$BUCKET" --policy "{
  \"Version\": \"2012-10-17\",
  \"Statement\": [{
    \"Sid\": \"LecturaPublica\",
    \"Effect\": \"Allow\",
    \"Principal\": \"*\",
    \"Action\": \"s3:GetObject\",
    \"Resource\": \"arn:aws:s3:::$BUCKET/*\"
  }]
}"
echo "Sitio: $FRONT_URL"

# --- Elastic IP ----------------------------------------------------------------------
paso "Elastic IP (IP fija para la API)"
if [ -z "$ALLOC_ID" ] || ! aws ec2 describe-addresses --allocation-ids "$ALLOC_ID" >/dev/null 2>&1; then
  # Si quedo una IP suelta de un intento anterior se reutiliza en vez de reservar otra
  ALLOC_ID="$(aws ec2 describe-addresses --query 'Addresses[?AssociationId==null].AllocationId | [0]' --output text)"
  if [ -z "$ALLOC_ID" ] || [ "$ALLOC_ID" = "None" ]; then
    ALLOC_ID="$(aws ec2 allocate-address --domain vpc --query AllocationId --output text)"
  fi
fi
ELASTIC_IP="$(aws ec2 describe-addresses --allocation-ids "$ALLOC_ID" --query 'Addresses[0].PublicIp' --output text)"
echo "IP: $ELASTIC_IP"
guardar_estado

# --- EC2 -----------------------------------------------------------------------------
paso "Creando la EC2 ($TIPO). Se instala sola al arrancar."
USER_DATA="$(mktemp)"
trap 'rm -f "$USER_DATA"' EXIT
cat > "$USER_DATA" <<EOF
#!/bin/bash
exec > >(tee -a /var/log/banquito-deploy.log) 2>&1
echo "Inicio de la instalacion: \$(date)"
cat > /etc/banquito.env <<VARS
ELASTIC_IP=$ELASTIC_IP
BUCKET=$BUCKET
REGION=$REGION
FRONT_URL=$FRONT_URL
REPO_DIR=/home/ec2-user/Proyecto_Banca
VARS
dnf install -y git
sudo -u ec2-user git clone -b $RAMA $REPO_URL /home/ec2-user/Proyecto_Banca
bash /home/ec2-user/Proyecto_Banca/deploy/ec2-instalar.sh
EOF

# LabInstanceProfile (LabRole) le da a la EC2 permiso para subir el frontend al bucket
INSTANCE_ID="$(aws ec2 run-instances \
  --image-id "$AMI" \
  --instance-type "$TIPO" \
  --key-name "$KEY_NAME" \
  --security-group-ids "$SG_ID" \
  --iam-instance-profile Name=LabInstanceProfile \
  --user-data "file://$USER_DATA" \
  --block-device-mappings '[{"DeviceName":"/dev/xvda","Ebs":{"VolumeSize":20,"VolumeType":"gp3"}}]' \
  --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=$NOMBRE-backend}]" \
  --query 'Instances[0].InstanceId' --output text)"
guardar_estado
echo "Instancia: $INSTANCE_ID. Esperando que encienda..."
aws ec2 wait instance-running --instance-ids "$INSTANCE_ID"
aws ec2 associate-address --instance-id "$INSTANCE_ID" --allocation-id "$ALLOC_ID" >/dev/null
echo "Encendida y con la IP $ELASTIC_IP asociada."

# --- URL_PROYECTO.txt ----------------------------------------------------------------
# Si los scripts se copiaron fuera del repositorio, el archivo se crea junto a ellos
URL_FILE="$RAIZ/URL_PROYECTO.txt"
if [ ! -f "$URL_FILE" ]; then
  URL_FILE="$DIR/URL_PROYECTO.txt"
  printf 'Banquito - URLs del proyecto en AWS\n\nFrontend:\nhttp://NOMBRE-BUCKET.s3-website-us-east-1.amazonaws.com\n\nAPI:\nhttp://ELASTIC_IP/api/health\n' > "$URL_FILE"
fi
sed -i \
  -e "s|^http://NOMBRE-BUCKET.s3-website-us-east-1.amazonaws.com$|$FRONT_URL|" \
  -e "s|^http://ELASTIC_IP/api/health$|http://$ELASTIC_IP/api/health|" \
  "$URL_FILE"
echo "URLs escritas en $URL_FILE"

# --- Esperar la instalacion ------------------------------------------------------------
paso "Instalando dentro de la EC2 (tarda entre 8 y 15 minutos). No cierres la terminal."
echo "Si quieres ver el detalle en otra terminal:  bash deploy/aws-estado.sh --log"
INICIO=$SECONDS
API_OK=""
FRONT_OK=""
while [ $((SECONDS - INICIO)) -lt 1500 ]; do
  if [ -z "$API_OK" ] && curl -fs -m 5 "http://$ELASTIC_IP/api/health" >/dev/null 2>&1; then
    API_OK=1
    printf '\n  API lista\n'
  fi
  # El front cuenta como publicado solo si el JS compilado apunta a esta IP
  # (el bucket puede tener una version vieja de un despliegue anterior)
  JS="$(curl -fs -m 5 "$FRONT_URL" 2>/dev/null | grep -o 'assets/index-[^"]*\.js' | head -n 1 || true)"
  if [ -z "$FRONT_OK" ] && [ -n "$JS" ] && curl -fs -m 10 "$FRONT_URL/$JS" 2>/dev/null | grep -q "$ELASTIC_IP"; then
    FRONT_OK=1
    printf '\n  Frontend publicado\n'
  fi
  if [ -n "$API_OK" ] && [ -n "$FRONT_OK" ]; then
    break
  fi
  printf '.'
  sleep 20
done

echo
if [ -n "$API_OK" ] && [ -n "$FRONT_OK" ]; then
  cat <<EOF

=====================================================================
 Banquito desplegado
 Frontend:  $FRONT_URL
 API:       http://$ELASTIC_IP/api/health
 Swagger:   http://$ELASTIC_IP/swagger-ui.html
 SSH:       ssh -i $KEY_FILE ec2-user@$ELASTIC_IP
 Las URLs quedaron escritas en URL_PROYECTO.txt
=====================================================================
EOF
else
  echo "La instalacion todavia no termina o fallo. Revisa el log con:  bash deploy/aws-estado.sh --log"
  exit 1
fi
