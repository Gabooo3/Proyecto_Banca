#!/usr/bin/env bash
# Instala los atajos de la presentacion. Uso:  bash presentacion/instalar-alias.sh
# Reemplaza ~/.defensa.sh (deja un respaldo en ~/.defensa.sh.bak).
set -eu
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"

if [ -f ~/.defensa.sh ]; then
  cp ~/.defensa.sh ~/.defensa.sh.bak
  echo "Respaldo de tus alias anteriores: ~/.defensa.sh.bak"
fi

cat > ~/.defensa.sh <<TXT
export BQ="$RAIZ"
. "\$BQ/presentacion/defensa.sh"
TXT

grep -q 'defensa.sh' ~/.bashrc || echo '. ~/.defensa.sh' >> ~/.bashrc
echo "Listo. Abre una terminal nueva (o escribe: source ~/.bashrc) y prueba: ayuda"
