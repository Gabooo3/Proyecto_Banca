# Atajos para la presentacion de Banquito.
# Se cargan desde ~/.defensa.sh (lo deja listo instalar-alias.sh).
# Escribe "ayuda" para ver la lista.

# La raiz del proyecto se calcula desde donde esta este archivo
BQ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
JAVA_BQ="$BQ/backend/src/main/java/cl/duoc/banquito"
FRONT_URL_BQ="http://banquito-front-471112730579.s3-website-us-east-1.amazonaws.com"
API_URL_BQ="http://32.196.199.230/api"

# Entra a la carpeta, lista y marca que archivo abrir
_ir() {
  cd "$1" || return
  echo "${PWD#"$BQ"/}"
  ls --color=auto
  shift
  for f in "$@"; do echo "-> $f"; done
}


# --- Carpetas ---------------------------------------------------------------
bq()         { _ir "$BQ" README.md; }
front()      { _ir "$BQ/frontend" package.json index.html; }
back()       { _ir "$BQ/backend" pom.xml; }
html()       { _ir "$BQ/frontend" index.html; }
css()        { _ir "$BQ/frontend/src/styles" banquito.css; }
paginas()    { _ir "$BQ/frontend/src/pages" Home.tsx Login.tsx Registro.tsx; }
panel()      { _ir "$BQ/frontend/src/pages/panel" Transferir.tsx Clientes.tsx; }
comp()       { _ir "$BQ/frontend/src/components" Header.tsx ProtectedRoute.tsx; }
rutas()      { _ir "$BQ/frontend/src" App.tsx; }
conexion()   { _ir "$BQ/frontend/src" api.ts; }
sesion()     { _ir "$BQ/frontend/src/context" AuthContext.tsx; }
tests()      { _ir "$BQ/frontend/src" utils.test.ts components/ProtectedRoute.test.tsx pages/Login.test.tsx; }
api()        { _ir "$JAVA_BQ/controller" UsuarioController.java CuentaController.java; }
servicios()  { _ir "$JAVA_BQ/service" TransaccionService.java; }
entidades()  { _ir "$JAVA_BQ/entity" Usuario.java Cuenta.java; }
repos()      { _ir "$JAVA_BQ/repository" CuentaRepository.java; }
seguridad()  { _ir "$JAVA_BQ/security" JwtService.java JwtAuthFilter.java; }
config()     { _ir "$JAVA_BQ/config" SecurityConfig.java; }
bd()         { _ir "$BQ/backend/src/main/resources" application.yml; }
dock()       { _ir "$BQ/backend" Dockerfile docker-compose.prod.yml; }
deploy()     { _ir "$BQ/deploy" aws-desplegar.sh ec2-instalar.sh; }

# --- Comandos -----------------------------------------------------------------
ver()        { cat -n "$@"; }
historial()  { git -C "$BQ" log --oneline --graph --all --decorate -n 25; }
ramas()      { git -C "$BQ" branch -a; git -C "$BQ" remote -v; }
pruebas()    { (cd "$BQ/frontend" && npm test); }
cobertura()  { (cd "$BQ/frontend" && npm run coverage); }
salud()      { curl -s "$API_URL_BQ/health"; echo; }
estado()     { (cd "$BQ" && bash deploy/aws-estado.sh); }
web()        { xdg-open "$FRONT_URL_BQ" >/dev/null 2>&1 & }
swagger()    { xdg-open "${API_URL_BQ%/api}/swagger-ui.html" >/dev/null 2>&1 & }
entrar()     {
  curl -s -X POST "$API_URL_BQ/auth/login" -H 'Content-Type: application/json' \
    -d "{\"rut\":\"${1:-22222222-2}\",\"password\":\"${2:-Cliente123}\"}"
  echo
}
prohibido()  {
  local t
  t="$(curl -s -X POST "$API_URL_BQ/auth/login" -H 'Content-Type: application/json' \
    -d '{"rut":"22222222-2","password":"Cliente123"}' | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')"
  curl -s -o /dev/null -w "GET /api/usuarios con token de CLIENTE -> HTTP %{http_code}\n" \
    -H "Authorization: Bearer $t" "$API_URL_BQ/usuarios"
}
sintoken()   { curl -s -o /dev/null -w "GET /api/usuarios sin token -> HTTP %{http_code}\n" "$API_URL_BQ/usuarios"; }

# --- Puntos de la pauta (abren la carpeta del punto) ---------------------------------
p1() { html; }
p2() { paginas; }
p3() { bq; }
p4() { front; }
p5() { tests; }
p6() { back; }
p7() { api; }
p8() { config; }

ayuda() {
  cat <<'TXT'
Puntos:    p1 html/css   p2 formularios   p3 git   p4 front/responsivo
           p5 pruebas    p6 backend+bd    p7 rest/crud   p8 login/roles
Carpetas:  bq front back html css paginas panel comp rutas conexion sesion tests
           api servicios entidades repos seguridad config bd dock deploy
Comandos:  ver ARCHIVO (cat con numeros de linea)   historial   ramas
           pruebas   cobertura   salud   estado   web   swagger
           entrar [rut clave]   sintoken   prohibido
TXT
}
