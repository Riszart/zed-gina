#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Si mysql no esta en PATH pero XAMPP esta instalado, agregar /opt/lampp/bin AL FINAL
# para conservar el PHP >= 8.4 nativo del sistema y usar el MySQL de XAMPP.
if ! command -v mysql >/dev/null 2>&1 && [ -x "/opt/lampp/bin/mysql" ]; then
  export PATH="${PATH}:/opt/lampp/bin"
fi

DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-3306}"
DB_USER="${DB_USER:-root}"
DB_PASS="${DB_PASS:-}"

echo "=================================================================="
echo "  Z3dGina SmartPOS & Web v5.0 — Arranque Local Nativo (SIN Docker)"
echo "=================================================================="

# 1. Copiar archivos .env si no existen
[ -f "${ROOT_DIR}/1_backend-api/.env" ] || cp "${ROOT_DIR}/1_backend-api/.env.example" "${ROOT_DIR}/1_backend-api/.env"
[ -f "${ROOT_DIR}/2_frontend-admin-pos/.env" ] || cp "${ROOT_DIR}/2_frontend-admin-pos/.env.example" "${ROOT_DIR}/2_frontend-admin-pos/.env"
[ -f "${ROOT_DIR}/3_pagina-web-clientes/.env" ] || cp "${ROOT_DIR}/3_pagina-web-clientes/.env.example" "${ROOT_DIR}/3_pagina-web-clientes/.env"

# 2. Importar esquema (21 tablas) y seed inicial en MySQL 8.4 local
echo "[1/4] Configurando base de datos MySQL local (z3dgina_smartpos)..."
MYSQL_CMD=(mysql -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_USER}")
if [ -n "${DB_PASS}" ]; then
  MYSQL_CMD+=("-p${DB_PASS}")
fi
"${MYSQL_CMD[@]}" < "${ROOT_DIR}/4_base-de-datos/01_schema_ddl.sql"
"${MYSQL_CMD[@]}" < "${ROOT_DIR}/4_base-de-datos/02_seed_inicial.sql"

# 3. Instalar dependencias del Backend Laravel 13
echo "[2/4] Preparando Backend API (Laravel 13 / PHP 8.4+)..."
cd "${ROOT_DIR}/1_backend-api"
if [ ! -d "vendor" ]; then
  composer install --no-interaction --prefer-dist
fi
if ! grep -q "^APP_KEY=base64:" .env; then
  php artisan key:generate --force
fi
php artisan migrate --force

# 4. Instalar dependencias de los dos Frontends React 19
echo "[3/4] Preparando Frontend Admin/POS (React 19 + CSS Puro)..."
cd "${ROOT_DIR}/2_frontend-admin-pos"
[ -d "node_modules" ] || npm install

echo "[4/4] Preparando Página Web Clientes (React 19 + Sass + Pug.js)..."
cd "${ROOT_DIR}/3_pagina-web-clientes"
[ -d "node_modules" ] || npm install

# 5. Levantar los 3 servicios en paralelo
echo ""
echo "Levantando servicios locales..."
echo "  -> API Laravel 13:         http://localhost:8000/api/v1"
echo "  -> Admin / POS (CSS Puro): http://localhost:5173"
echo "  -> Web Clientes (Pug/Sass):http://localhost:5174"
echo ""
echo "NOTA: Si es el primer arranque, abre http://localhost:5173 para crear al primer Dueño."
echo "Presiona Ctrl+C para detener todos los servicios."

trap 'kill 0' SIGINT SIGTERM EXIT

(cd "${ROOT_DIR}/1_backend-api" && php artisan serve --host=0.0.0.0 --port=8000) &
(cd "${ROOT_DIR}/2_frontend-admin-pos" && npm run dev -- --port 5173) &
(cd "${ROOT_DIR}/3_pagina-web-clientes" && npm run dev -- --port 5174) &

wait
