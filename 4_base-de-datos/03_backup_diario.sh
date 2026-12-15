#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKUP_DIR="${SCRIPT_DIR}/04_backups_diarios"
mkdir -p "${BACKUP_DIR}"

DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-3306}"
DB_NAME="${DB_NAME:-z3dgina_smartpos}"
DB_USER="${DB_USER:-root}"
DB_PASS="${DB_PASS:-}"

TIMESTAMP="$(date +%Y-%m-%d_%H-%M-%S)"
OUT_FILE="${BACKUP_DIR}/z3dgina_backup_${TIMESTAMP}.sql"

if [ -n "${DB_PASS}" ]; then
  mysqldump -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_USER}" -p"${DB_PASS}" --routines --triggers --single-transaction "${DB_NAME}" > "${OUT_FILE}"
else
  mysqldump -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_USER}" --routines --triggers --single-transaction "${DB_NAME}" > "${OUT_FILE}"
fi

echo "[OK] Respaldo generado en: ${OUT_FILE}"
