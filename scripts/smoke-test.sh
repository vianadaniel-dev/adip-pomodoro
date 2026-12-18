#!/bin/bash
# ==============================================================================
# ADIP Pomodoro — Smoke Test End-to-End (Bash / Linux / macOS / EC2)
# Verifica Frontend, Healthcheck DB, Auth JWT, CRUD de Tareas y Transacción ACID.
# Uso:
#   ./scripts/smoke-test.sh                     # prueba http://127.0.0.1
#   ./scripts/smoke-test.sh http://<IP_EC2>
# ==============================================================================
set -euo pipefail

BASE_URL="${1:-http://127.0.0.1}"
BASE_URL="${BASE_URL%/}"

if ! command -v python3 >/dev/null 2>&1; then
  echo "[Error] python3 es requerido para analizar respuestas JSON." >&2
  exit 1
fi

pass() { echo "[OK]   $1"; }
fail() { echo "[FAIL] $1" >&2; exit 1; }

echo "======================================================================"
echo " ADIP Pomodoro — Smoke Test E2E (${BASE_URL})"
echo "======================================================================"

# 1. Frontend SPA
FRONT_CODE="$(curl -sS -o /dev/null -w '%{http_code}' "${BASE_URL}/")"
[[ "${FRONT_CODE}" == "200" ]] || fail "Frontend respondió HTTP ${FRONT_CODE} (esperado 200)"
pass "1/7 Frontend SPA disponible (HTTP 200)"

# 2. Healthcheck API + PostgreSQL
HEALTH_JSON="$(curl -fsS "${BASE_URL}/api/health")"
python3 -c 'import json,sys; d=json.loads(sys.argv[1]); assert d.get("status")=="ok" and d.get("database")=="connected"' "${HEALTH_JSON}" \
  || fail "Healthcheck inesperado: ${HEALTH_JSON}"
pass "2/7 GET /api/health -> status=ok, database=connected"

# 3. Registro de usuario temporal
STAMP="$(date +%s)"
TEST_EMAIL="smoke.${STAMP}@adip.local"
TEST_PASS="AdipSmoke2026!"

REG_JSON="$(curl -fsS -X POST "${BASE_URL}/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"${TEST_EMAIL}\",\"password\":\"${TEST_PASS}\",\"displayName\":\"Smoke Test\"}")"
TOKEN="$(python3 -c 'import json,sys; d=json.loads(sys.argv[1]); print(d["token"])' "${REG_JSON}")"
[[ -n "${TOKEN}" ]] || fail "No se recibió token JWT en /api/auth/register"
pass "3/7 POST /api/auth/register -> usuario creado y JWT emitido"

# 4. Validación de sesión JWT (/api/auth/me)
ME_JSON="$(curl -fsS "${BASE_URL}/api/auth/me" -H "Authorization: Bearer ${TOKEN}")"
python3 -c 'import json,sys; d=json.loads(sys.argv[1]); assert d["user"]["email"]==sys.argv[2]' "${ME_JSON}" "${TEST_EMAIL}" \
  || fail "GET /api/auth/me no devolvió el usuario esperado"
pass "4/7 GET /api/auth/me -> identidad JWT verificada"

# 5. Creación de tarea (activa automáticamente)
TASK_JSON="$(curl -fsS -X POST "${BASE_URL}/api/tasks" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"title":"Tarea de verificación E2E","estimatedPomodoros":2}')"
TASK_ID="$(python3 -c 'import json,sys; d=json.loads(sys.argv[1]); assert d["task"]["isActive"] is True; print(d["task"]["id"])' "${TASK_JSON}")"
pass "5/7 POST /api/tasks -> tarea creada y marcada como activa (${TASK_ID})"

# 6. Registro transaccional ACID de sesión Pomodoro
SESS_JSON="$(curl -fsS -X POST "${BASE_URL}/api/sessions" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d "{\"mode\":\"focus\",\"durationMinutes\":25,\"taskId\":\"${TASK_ID}\",\"tzOffsetMinutes\":300}")"
python3 -c 'import json,sys; d=json.loads(sys.argv[1]); assert d["updatedTask"]["completedPomodoros"]==1 and d["stats"]["completedPomodoros"]>=1' "${SESS_JSON}" \
  || fail "POST /api/sessions no actualizó tarea/estadísticas correctamente: ${SESS_JSON}"
pass "6/7 POST /api/sessions -> transacción ACID confirmada (+1 pomodoro y stats actualizadas)"

# 7. Eliminación de tarea (HTTP 204)
DEL_CODE="$(curl -sS -o /dev/null -w '%{http_code}' -X DELETE "${BASE_URL}/api/tasks/${TASK_ID}" \
  -H "Authorization: Bearer ${TOKEN}")"
[[ "${DEL_CODE}" == "204" ]] || fail "DELETE /api/tasks/${TASK_ID} respondió HTTP ${DEL_CODE} (esperado 204)"
pass "7/7 DELETE /api/tasks/:id -> tarea eliminada (HTTP 204)"

echo "======================================================================"
echo " TODAS LAS VERIFICACIONES E2E PASARON CORRECTAMENTE (7/7)"
echo "======================================================================"
