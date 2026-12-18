#!/bin/bash
# ==============================================================================
# ADIP Pomodoro — Despliegue y actualización en producción (AWS EC2)
# Uso:
#   ./scripts/deploy-update.sh           # git pull + docker compose build + healthcheck
#   ./scripts/deploy-update.sh --no-pull # solo build + up + healthcheck
# ==============================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${ROOT_DIR}"

DO_PULL=true
for arg in "$@"; do
  case "${arg}" in
    --no-pull)
      DO_PULL=false
      ;;
    -h|--help)
      echo "Uso: $0 [--no-pull]"
      exit 0
      ;;
    *)
      echo "[Error] Opción no reconocida: ${arg}" >&2
      exit 1
      ;;
  esac
done

if [[ ! -f ".env" ]]; then
  echo "[Error] No se encontró .env en ${ROOT_DIR}." >&2
  echo "        Ejecuta primero: ./scripts/init-prod-env.sh" >&2
  exit 1
fi

JWT_LEN="$(grep -E '^JWT_SECRET=' .env | head -n1 | cut -d'=' -f2- | tr -d '[:space:]' | wc -c)"
if [[ "${JWT_LEN}" -lt 32 ]]; then
  echo "[Error] JWT_SECRET en .env debe tener al menos 32 caracteres (actual: ${JWT_LEN})." >&2
  exit 1
fi

if [[ "${DO_PULL}" == "true" ]]; then
  echo "[ADIP Deploy] Actualizando código desde Git..."
  git pull --ff-only
fi

echo "[ADIP Deploy] Construyendo y levantando servicios de producción..."
docker compose -f docker-compose.prod.yml up -d --build --remove-orphans

DOMAIN_VAL="$(grep -E '^DOMAIN=' .env 2>/dev/null | head -n1 | cut -d'=' -f2- | tr -d '[:space:]' || true)"
if [[ -n "${DOMAIN_VAL}" && "${DOMAIN_VAL}" != ":80" ]]; then
  HEALTH_URL="https://${DOMAIN_VAL}/api/health"
else
  HEALTH_URL="http://127.0.0.1/api/health"
fi

echo "[ADIP Deploy] Esperando respuesta saludable en ${HEALTH_URL} ..."
HEALTH_OK=false
for attempt in $(seq 1 30); do
  RESPONSE="$(curl -sS --max-time 5 "${HEALTH_URL}" 2>/dev/null || true)"
  if echo "${RESPONSE}" | grep -q '"status":"ok"' && echo "${RESPONSE}" | grep -q '"database":"connected"'; then
    HEALTH_OK=true
    echo "[ADIP Deploy] Healthcheck OK (intento ${attempt}/30): ${RESPONSE}"
    break
  fi
  sleep 2
done

echo ""
docker compose -f docker-compose.prod.yml ps

if [[ "${HEALTH_OK}" != "true" ]]; then
  echo "[Error] El backend no respondió saludable a tiempo. Últimos logs:" >&2
  docker compose -f docker-compose.prod.yml logs --tail=40 backend >&2
  exit 1
fi

echo "[ADIP Deploy] Despliegue finalizado con éxito."
