<#
.SYNOPSIS
    ADIP Pomodoro - Smoke Test End-to-End (Windows PowerShell 5.1+)
.DESCRIPTION
    Verifica de extremo a extremo el despliegue de ADIP Pomodoro:
    Frontend SPA, /api/health + PostgreSQL, Auth JWT, CRUD de Tareas y Transaccion ACID de Sesiones.
.EXAMPLE
    .\scripts\smoke-test.ps1 -BaseUrl http://localhost
    .\scripts\smoke-test.ps1 -BaseUrl http://3.80.12.34
#>
param(
    [string]$BaseUrl = "http://localhost"
)

$ErrorActionPreference = "Stop"
$BaseUrl = $BaseUrl.TrimEnd("/")

function Write-Pass {
    param([string]$Message)
    Write-Host "[OK]   $Message" -ForegroundColor Green
}

function Fail-Test {
    param([string]$Message)
    Write-Host "[FAIL] $Message" -ForegroundColor Red
    exit 1
}

Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host " ADIP Pomodoro - Smoke Test E2E ($BaseUrl)" -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor Cyan

try {
    # 1. Frontend SPA
    $front = Invoke-WebRequest -Uri "$BaseUrl/" -UseBasicParsing -TimeoutSec 15
    if ($front.StatusCode -ne 200) {
        Fail-Test "Frontend respondio HTTP $($front.StatusCode) (esperado 200)"
    }
    Write-Pass "1/7 Frontend SPA disponible (HTTP 200)"

    # 2. Healthcheck API + PostgreSQL
    $health = Invoke-RestMethod -Uri "$BaseUrl/api/health" -Method Get -TimeoutSec 15
    if ($health.status -ne "ok" -or $health.database -ne "connected") {
        Fail-Test "Healthcheck inesperado: $($health | ConvertTo-Json -Compress)"
    }
    Write-Pass "2/7 GET /api/health -> status=ok, database=connected"

    # 3. Registro de usuario temporal
    $stamp = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
    $email = "smoke.$stamp@adip.local"
    $password = "AdipSmoke2026!"

    $regBody = @{
        email       = $email
        password    = $password
        displayName = "Smoke Test"
    } | ConvertTo-Json

    $reg = Invoke-RestMethod -Uri "$BaseUrl/api/auth/register" -Method Post -ContentType "application/json" -Body $regBody -TimeoutSec 15
    if (-not $reg.token) {
        Fail-Test "No se recibio token JWT en /api/auth/register"
    }
    $headers = @{ Authorization = "Bearer $($reg.token)" }
    Write-Pass "3/7 POST /api/auth/register -> usuario creado y JWT emitido"

    # 4. Validacion de sesion JWT (/api/auth/me)
    $me = Invoke-RestMethod -Uri "$BaseUrl/api/auth/me" -Method Get -Headers $headers -TimeoutSec 15
    if ($me.user.email -ne $email) {
        Fail-Test "GET /api/auth/me devolvio un correo distinto al esperado"
    }
    Write-Pass "4/7 GET /api/auth/me -> identidad JWT verificada"

    # 5. Creacion de tarea (activa automaticamente)
    $taskBody = @{
        title              = "Tarea de verificacion E2E"
        estimatedPomodoros = 2
    } | ConvertTo-Json

    $taskRes = Invoke-RestMethod -Uri "$BaseUrl/api/tasks" -Method Post -Headers $headers -ContentType "application/json" -Body $taskBody -TimeoutSec 15
    if (-not $taskRes.task.id -or -not $taskRes.task.isActive) {
        Fail-Test "POST /api/tasks no creo la tarea activa esperada"
    }
    $taskId = $taskRes.task.id
    Write-Pass "5/7 POST /api/tasks -> tarea creada y marcada como activa ($taskId)"

    # 6. Registro transaccional ACID de sesion Pomodoro
    $sessionBody = @{
        mode            = "focus"
        durationMinutes = 25
        taskId          = $taskId
        tzOffsetMinutes = 300
    } | ConvertTo-Json

    $sessRes = Invoke-RestMethod -Uri "$BaseUrl/api/sessions" -Method Post -Headers $headers -ContentType "application/json" -Body $sessionBody -TimeoutSec 15
    if ($sessRes.updatedTask.completedPomodoros -ne 1 -or $sessRes.stats.completedPomodoros -lt 1) {
        Fail-Test "POST /api/sessions no incremento el contador ACID correctamente"
    }
    Write-Pass "6/7 POST /api/sessions -> transaccion ACID confirmada (+1 pomodoro y stats actualizadas)"

    # 7. Eliminacion de tarea (HTTP 204)
    $del = Invoke-WebRequest -Uri "$BaseUrl/api/tasks/$taskId" -Method Delete -Headers $headers -UseBasicParsing -TimeoutSec 15
    if ($del.StatusCode -ne 204) {
        Fail-Test "DELETE /api/tasks/$taskId respondio HTTP $($del.StatusCode) (esperado 204)"
    }
    Write-Pass "7/7 DELETE /api/tasks/:id -> tarea eliminada (HTTP 204)"

    Write-Host "======================================================================" -ForegroundColor Green
    Write-Host " TODAS LAS VERIFICACIONES E2E PASARON CORRECTAMENTE (7/7)" -ForegroundColor Green
    Write-Host "======================================================================" -ForegroundColor Green
}
catch {
    Fail-Test "Error durante el smoke test: $($_.Exception.Message)"
}
