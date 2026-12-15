#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=================================================================="
echo "  ZED-GINA SmartPOS & Web — Configurador de Producción HTTPS + TWA"
echo "=================================================================="
echo ""
echo "IMPORTANTE: Para TWA (Trusted Web Activity) y producción, todas las"
echo "URLs deben iniciar obligatoriamente con https://"
echo ""

URL_WEB="${1:-}"
URL_POS="${2:-}"
URL_API="${3:-}"
SHA256_FP="${4:-}"

if [ -z "${URL_WEB}" ]; then
  read -rp "1) URL HTTPS de la Tienda Web (ej. https://zedgina.pe): " URL_WEB
fi
if [ -z "${URL_POS}" ]; then
  read -rp "2) URL HTTPS del Sistema POS/Admin (ej. https://pos.zedgina.pe): " URL_POS
fi
if [ -z "${URL_API}" ]; then
  read -rp "3) URL HTTPS de la API Backend (ej. https://api.zedgina.pe): " URL_API
fi
if [ -z "${SHA256_FP}" ]; then
  read -rp "4) Huella SHA-256 de tu firma Android TWA (Enter si aún no la tienes): " SHA256_FP
fi

SHA256_FP="${SHA256_FP:-REEMPLAZAR_CON_HUELLA_SHA256_DEL_KEYSTORE_ANDROID}"

# Quitar slash final si el usuario lo puso
URL_WEB="${URL_WEB%/}"
URL_POS="${URL_POS%/}"
URL_API="${URL_API%/}"

if [[ ! "${URL_WEB}" =~ ^https:// ]] || [[ ! "${URL_POS}" =~ ^https:// ]] || [[ ! "${URL_API}" =~ ^https:// ]]; then
  echo "[ERROR] Todas las URLs deben comenzar con https:// (ejemplo: https://zedgina.pe)"
  exit 1
fi

HOST_WEB="${URL_WEB#https://}"
HOST_POS="${URL_POS#https://}"
HOST_API="${URL_API#https://}"

echo ""
echo "[1/4] Configurando Backend Laravel 13 en modo producción HTTPS..."
ENV_BACKEND="${ROOT_DIR}/1_backend-api/.env"
[ -f "${ENV_BACKEND}" ] || cp "${ROOT_DIR}/1_backend-api/.env.production.example" "${ENV_BACKEND}"

python3 - << PY
import re, pathlib

env_path = pathlib.Path("${ENV_BACKEND}")
txt = env_path.read_text(encoding="utf-8")

updates = {
    "APP_ENV": "production",
    "APP_DEBUG": "false",
    "APP_URL": "${URL_API}",
    "FORCE_HTTPS": "true",
    "SESSION_SECURE_COOKIE": "true",
    "FRONTEND_WEB_URL": "${URL_WEB}",
    "FRONTEND_POS_URL": "${URL_POS}",
    "CORS_ALLOWED_ORIGINS": "${URL_WEB},${URL_POS}",
    "SANCTUM_STATEFUL_DOMAINS": "${HOST_WEB},${HOST_POS}",
}

for k, v in updates.items():
    if re.search(rf"^{k}=", txt, flags=re.M):
        txt = re.sub(rf"^{k}=.*$", f"{k}={v}", txt, flags=re.M)
    else:
        txt += f"\n{k}={v}"

env_path.write_text(txt.strip() + "\n", encoding="utf-8")
PY

echo "[2/4] Actualizando Digital Asset Links (.well-known/assetlinks.json) y twa-manifest.json..."
python3 - << PY
import json, pathlib

root = pathlib.Path("${ROOT_DIR}")
sha = "${SHA256_FP}".strip().upper()

links = [
    {
        "relation": ["delegate_permission/common.handle_all_urls"],
        "target": {
            "namespace": "android_app",
            "package_name": "com.zedgina.tienda",
            "sha256_cert_fingerprints": [sha],
        },
    },
    {
        "relation": ["delegate_permission/common.handle_all_urls"],
        "target": {
            "namespace": "android_app",
            "package_name": "com.zedgina.smartpos",
            "sha256_cert_fingerprints": [sha],
        },
    },
]

for rel in [
    "2_frontend-admin-pos/public/.well-known/assetlinks.json",
    "3_pagina-web-clientes/public/.well-known/assetlinks.json",
]:
    p = root / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(links, indent=2) + "\n", encoding="utf-8")

# Actualizar twa-manifest.json de ambos proyectos
pos_twa_path = root / "2_frontend-admin-pos/twa-manifest.json"
pos_twa = json.loads(pos_twa_path.read_text(encoding="utf-8"))
pos_twa["host"] = "${HOST_POS}"
pos_twa["iconUrl"] = "${URL_POS}/icons/icon-512.png"
pos_twa["maskableIconUrl"] = "${URL_POS}/icons/icon-maskable-512.png"
pos_twa["webManifestUrl"] = "${URL_POS}/manifest.webmanifest"
pos_twa["fullScopeUrl"] = "${URL_POS}/"
pos_twa_path.write_text(json.dumps(pos_twa, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

web_twa_path = root / "3_pagina-web-clientes/twa-manifest.json"
web_twa = json.loads(web_twa_path.read_text(encoding="utf-8"))
web_twa["host"] = "${HOST_WEB}"
web_twa["iconUrl"] = "${URL_WEB}/icons/icon-512.png"
web_twa["maskableIconUrl"] = "${URL_WEB}/icons/icon-maskable-512.png"
web_twa["webManifestUrl"] = "${URL_WEB}/manifest.webmanifest"
web_twa["fullScopeUrl"] = "${URL_WEB}/"
web_twa_path.write_text(json.dumps(web_twa, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
PY

echo "[3/4] Configurando y compilando 2_frontend-admin-pos para HTTPS..."
printf "VITE_API_URL=%s/api/v1\n" "${URL_API}" > "${ROOT_DIR}/2_frontend-admin-pos/.env"
printf "VITE_API_URL=%s/api/v1\n" "${URL_API}" > "${ROOT_DIR}/2_frontend-admin-pos/.env.production"
cd "${ROOT_DIR}/2_frontend-admin-pos"
[ -d "node_modules" ] || npm install
npm run build

echo "[4/4] Configurando y compilando 3_pagina-web-clientes para HTTPS..."
printf "VITE_API_URL=%s/api/v1\n" "${URL_API}" > "${ROOT_DIR}/3_pagina-web-clientes/.env"
printf "VITE_API_URL=%s/api/v1\n" "${URL_API}" > "${ROOT_DIR}/3_pagina-web-clientes/.env.production"
cd "${ROOT_DIR}/3_pagina-web-clientes"
[ -d "node_modules" ] || npm install
npm run build

cd "${ROOT_DIR}/1_backend-api"
php artisan config:clear >/dev/null 2>&1 || true

echo ""
echo "=================================================================="
echo "  [OK] SISTEMA CONFIGURADO Y COMPILADO PARA PRODUCCIÓN HTTPS + TWA"
echo "=================================================================="
echo "  * Tienda Web (dist/):     ${URL_WEB}"
echo "  * Sistema POS (dist/):    ${URL_POS}"
echo "  * API Laravel:            ${URL_API}/api/v1"
echo "  * Asset Links TWA:        ${URL_WEB}/.well-known/assetlinks.json"
echo "                            ${URL_POS}/.well-known/assetlinks.json"
echo ""
echo "  Las carpetas listas para subir a tu servidor web (Nginx/Apache) son:"
echo "    - 2_frontend-admin-pos/dist/"
echo "    - 3_pagina-web-clientes/dist/"
echo "    - 1_backend-api/ (apuntando el VirtualHost a 1_backend-api/public)"
echo "=================================================================="
