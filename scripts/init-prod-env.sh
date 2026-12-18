#!/bin/bash
# ==============================================================================
# ADIP Pomodoro — Generador seguro de .env para producción (AWS EC2)
# Uso:
#   ./scripts/init-prod-env.sh                      # HTTP por IP pública
#   ./scripts/init-prod-env.sh --https              # HTTPS automático con <ip>.sslip.io
#   ./scripts/init-prod-env.sh --domain tudominio.com
#   ./scripts/init-prod-env.sh --force
# ==============================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="${ROOT_DIR}/.env"
FORCE=false
USE_HTTPS=false
CUSTOM_URL=""
CUSTOM_DOMAIN=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --force)
      FORCE=true
      shift
      ;;
    --https)
      USE_HTTPS=true
      shift
      ;;
    --domain)
      CUSTOM_DOMAIN="${2:-}"
      USE_HTTPS=true
      shift 2
      ;;
    --url)
      CUSTOM_URL="${2:-}"
      shift 2
      ;;
    -h|--help)
      echo "Uso: $0 [--https] [--domain tu-dominio.com] [--url http://<IP>] [--force]"
      exit 0
      ;;
    *)
      echo "[Error] Opción no reconocida: $1" >&2
      exit 1
      ;;
  esac
done

if [[ -f "${ENV_FILE}" && "${FORCE}" != "true" ]]; then
  echo "[ADIP Env] Ya existe ${ENV_FILE}. Usa --force si deseas regenerarlo."
  echo "           (Advertencia: cambiar POSTGRES_PASSWORD en un volumen existente romperá la conexión a PostgreSQL.)"
  exit 0
fi

detect_public_ip() {
  local token=""
  local ip=""

  # 1. Intentar metadatos IMDSv2 de AWS EC2
  token="$(curl -sS --max-time 2 -X PUT "http://169.254.169.254/latest/api/token" \
    -H "X-aws-ec2-metadata-token-ttl-seconds: 60" 2>/dev/null || true)"
  if [[ -n "${token}" ]]; then
    ip="$(curl -sS --max-time 2 -H "X-aws-ec2-metadata-token: ${token}" \
      "http://169.254.169.254/latest/meta-data/public-ipv4" 2>/dev/null || true)"
  fi

  # 2. Respaldo externo (checkip.amazonaws.com)
  if [[ -z "${ip}" ]]; then
    ip="$(curl -sS --max-time 4 "https://checkip.amazonaws.com" 2>/dev/null | tr -d '[:space:]' || true)"
  fi

  echo "${ip}"
}

DOMAIN=""
if [[ -n "${CUSTOM_DOMAIN}" ]]; then
  DOMAIN="${CUSTOM_DOMAIN}"
  FRONTEND_URL="https://${DOMAIN}"
elif [[ "${USE_HTTPS}" == "true" ]]; then
  PUBLIC_IP="$(detect_public_ip)"
  if [[ -n "${PUBLIC_IP}" ]]; then
    DOMAIN="${PUBLIC_IP//./-}.sslip.io"
    FRONTEND_URL="https://${DOMAIN}"
  else
    FRONTEND_URL="http://localhost"
    echo "[Advertencia] No se pudo detectar la IP pública para sslip.io; usando ${FRONTEND_URL}."
  fi
elif [[ -n "${CUSTOM_URL}" ]]; then
  FRONTEND_URL="${CUSTOM_URL%/}"
else
  PUBLIC_IP="$(detect_public_ip)"
  if [[ -n "${PUBLIC_IP}" ]]; then
    FRONTEND_URL="http://${PUBLIC_IP}"
  else
    FRONTEND_URL="http://localhost"
    echo "[Advertencia] No se pudo detectar la IP pública automáticamente; usando ${FRONTEND_URL}."
  fi
fi

POSTGRES_PASSWORD="$(openssl rand -hex 20)"
JWT_SECRET="$(openssl rand -hex 32)"

cat > "${ENV_FILE}" <<EOF
# ==============================================================================
# ADIP Pomodoro — Variables de Entorno de Producción (generado automáticamente)
# ==============================================================================

# --- PostgreSQL 16 ---
POSTGRES_DB=adip_db
POSTGRES_USER=adip_user
POSTGRES_PASSWORD=${POSTGRES_PASSWORD}

# --- Backend (Express + TypeScript) ---
NODE_ENV=production
PORT=4000
JWT_SECRET=${JWT_SECRET}
JWT_EXPIRES_IN=7d
FRONTEND_URL=${FRONTEND_URL}
CORS_ORIGINS=${FRONTEND_URL}

# --- Spotify OAuth 2.0 (Opcional — requiere HTTPS + dominio en producción) ---
SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
SPOTIFY_REDIRECT_URI=

# --- Frontend y Proxy HTTPS (Caddy + Nginx) ---
VITE_API_URL=
FRONTEND_PORT=80
DOMAIN=${DOMAIN}
EOF

chmod 600 "${ENV_FILE}"

echo "[ADIP Env] Archivo ${ENV_FILE} generado correctamente (permisos 600)."
echo "           FRONTEND_URL = ${FRONTEND_URL}"
echo "           DOMAIN       = ${DOMAIN:-:80 (HTTP)}"
echo "           JWT_SECRET   = (${#JWT_SECRET} caracteres generados con OpenSSL)"
