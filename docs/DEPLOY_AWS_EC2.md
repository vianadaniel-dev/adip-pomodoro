# Guía de Despliegue en AWS EC2 con Docker — ADIP Pomodoro

Este documento detalla el despliegue reproducible y automatizado de **ADIP Pomodoro** (Frontend React + Nginx, Backend Express/TypeScript y PostgreSQL 16) en una instancia **AWS EC2 (Ubuntu 24.04 LTS)** utilizando **AWS CLI** desde Windows PowerShell y **Docker Compose**.

---

## 1. Requisitos Previos

* Cuenta de AWS activa (capa gratuita o créditos disponibles).
* **AWS CLI v2** instalado y autenticado (`aws configure`).
* Repositorio del proyecto disponible en GitHub: `https://github.com/vianadaniel-dev/adip-pomodoro.git`.
* Terminal **PowerShell** en Windows posicionada en la raíz del repositorio `adip-pomodoro/`.

---

## 2. Verificación de Sesión y Región

Confirmar identidad activa y región configurada en AWS CLI:

```powershell
aws sts get-caller-identity
aws configure get region
```

---

## 3. Creación de Par de Llaves SSH (`.pem`)

Generar la llave privada fuera del repositorio (en `$HOME\.ssh`) para evitar exponerla accidentalmente en Git y restringir sus permisos en Windows:

```powershell
New-Item -ItemType Directory -Force -Path "$HOME\.ssh" | Out-Null
$KEY_PATH = "$HOME\.ssh\llave-adip.pem"

aws ec2 create-key-pair `
  --key-name llave-adip `
  --query 'KeyMaterial' `
  --output text | Out-File -Encoding ascii -FilePath $KEY_PATH

icacls $KEY_PATH /inheritance:r
icacls $KEY_PATH /grant:r "$($env:USERNAME):R"
```

> **Nota de seguridad:** `.gitignore` ya bloquea archivos `*.pem`, `*.key` y `*.ppk`, pero almacenar la llave en `$HOME\.ssh` añade una segunda capa de protección.

---

## 4. Configuración del Security Group

Crear un Security Group en la VPC por defecto con:
* **Puerto 22 (SSH)** restringido únicamente a tu IP pública actual (`/32`).
* **Puerto 80 (HTTP)** abierto al público (`0.0.0.0/0`) para acceder al frontend y proxy `/api/*` vía Nginx.
* El backend (puerto `4000`) y PostgreSQL (puerto `5432`) permanecen aislados dentro de la red interna de Docker (`adip_net`).

```powershell
$SG_ID = aws ec2 create-security-group `
  --group-name adip-prod-sg `
  --description "SSH (admin) y HTTP (80) para ADIP Pomodoro" `
  --query 'GroupId' `
  --output text

$MI_IP = (Invoke-RestMethod -Uri "https://checkip.amazonaws.com").Trim()

aws ec2 authorize-security-group-ingress --group-id $SG_ID --protocol tcp --port 22 --cidr "$MI_IP/32"
aws ec2 authorize-security-group-ingress --group-id $SG_ID --protocol tcp --port 80 --cidr "0.0.0.0/0"
aws ec2 authorize-security-group-ingress --group-id $SG_ID --protocol tcp --port 443 --cidr "0.0.0.0/0"

Write-Host "Security Group: $SG_ID | IP autorizada para SSH: $MI_IP/32"
```

---

## 5. Aprovisionamiento Automático (User Data)

El repositorio incluye el script [scripts/setup-docker.sh](../scripts/setup-docker.sh) con saltos de línea Unix (`LF`) sin BOM (evitando errores de `cloud-init` al lanzarlo desde Windows). Al iniciar la instancia, este script:

1. Crea **2 GB de memoria Swap** para evitar errores de memoria (*OOM*) durante la compilación de Docker en instancias micro.
2. Instala **Docker Engine**, **Docker Compose v2**, **Git** y **OpenSSL**.
3. Agrega el usuario `ubuntu` al grupo `docker` y habilita el servicio.

---

## 6. Lanzamiento de la Instancia EC2

Consultar la AMI oficial más reciente de **Ubuntu 24.04 LTS** y lanzar la instancia con **20 GB de disco `gp3`** (los 8 GB por defecto suelen quedarse cortos al compilar imágenes de Node, Vite y PostgreSQL; el Free Tier incluye hasta 30 GB):

```powershell
$AMI_ID = aws ssm get-parameter `
  --name /aws/service/canonical/ubuntu/server/24.04/stable/current/amd64/hvm/ebs-gp3/ami-id `
  --query 'Parameter.Value' `
  --output text

$INSTANCE_TYPE = "t3.micro" # Cambia a "t2.micro" si tu cuenta/región usa t2.micro en Free Tier

$INSTANCE_ID = aws ec2 run-instances `
  --image-id $AMI_ID `
  --instance-type $INSTANCE_TYPE `
  --key-name llave-adip `
  --security-group-ids $SG_ID `
  --block-device-mappings "DeviceName=/dev/sda1,Ebs={VolumeSize=20,VolumeType=gp3,DeleteOnTermination=true}" `
  --user-data file://scripts/setup-docker.sh `
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=ec2-adip-pomodoro}]' `
  --query 'Instances[0].InstanceId' `
  --output text

aws ec2 wait instance-running --instance-ids $INSTANCE_ID

$PUBLIC_IP = aws ec2 describe-instances `
  --instance-ids $INSTANCE_ID `
  --query 'Reservations[0].Instances[0].PublicIpAddress' `
  --output text

Write-Host "Instancia lista: $INSTANCE_ID | IP Publica: http://$PUBLIC_IP"
```

---

## 7. Conexión SSH y Verificación de Aprovisionamiento

Conectarse a la instancia desde PowerShell:

```powershell
ssh -i "$HOME\.ssh\llave-adip.pem" ubuntu@$PUBLIC_IP
```

Una vez dentro de la EC2, esperar a que termine `cloud-init` (User Data) y confirmar Docker:

```bash
cloud-init status --wait
docker --version && docker compose version
```

> Si te conectaste por SSH antes de que finalizara `cloud-init` y `docker ps` indica falta de permisos, cierra sesión (`exit`) y vuelve a entrar por SSH (o ejecuta `newgrp docker`) para cargar el grupo `docker`.

---

## 8. Despliegue de la Aplicación y Base de Datos

Dentro de la instancia EC2, clonar el repositorio y ejecutar los scripts de configuración y despliegue:

```bash
git clone https://github.com/vianadaniel-dev/adip-pomodoro.git
cd adip-pomodoro

# 1. Generar .env de producción con secretos criptográficos seguros (JWT >= 32 chars)
#    y detección automática de la IP pública de EC2
bash scripts/init-prod-env.sh

# 2. Construir contenedores, levantar el stack y esperar /api/health OK
bash scripts/deploy-update.sh --no-pull
```

Qué ocurre automáticamente en este paso:
* **PostgreSQL 16** crea la base de datos `adip_db` y persiste los datos en el volumen Docker `adip_postgres_data`.
* **Backend Express** espera a PostgreSQL y ejecuta de forma idempotente `backend/src/db/schema.sql` (`users`, `tasks`, `pomodoro_sessions`, `spotify_tokens`).
* **Frontend + Nginx** sirve la SPA compilada en el puerto `80` y enruta `/api/*` internamente hacia `http://backend:4000/api/*`.

---

## 9. Verificación End-to-End (Smoke Test)

### Desde tu PC en Windows (PowerShell)
```powershell
.\scripts\smoke-test.ps1 -BaseUrl "http://$PUBLIC_IP"
```

### O directamente dentro de la EC2 (Bash)
```bash
bash scripts/smoke-test.sh http://127.0.0.1
```

El script valida 7 puntos críticos automáticamente: disponibilidad del Frontend (`HTTP 200`), `/api/health` con PostgreSQL conectado, registro con bcrypt + JWT, verificación de identidad `/api/auth/me`, creación de tarea activa, registro transaccional ACID de sesión Pomodoro y limpieza de la tarea.

Luego abre en tu navegador:

```text
http://<IP_PUBLICA_EC2>
```

---

## 10. Actualizaciones Futuras

Cuando subas nuevos cambios a la rama `main` de GitHub, basta con conectarte por SSH a la EC2 y ejecutar:

```bash
cd ~/adip-pomodoro
bash scripts/deploy-update.sh
```

---

## 11. Notas Importantes de Producción

* **HTTP (`http://<IP>`) vs HTTPS (dominio):** Sobre HTTP público funcionan al 100% registro/login, temporizador Pomodoro, alertas sonoras (Web Audio API), gestor de tareas, estadísticas en PostgreSQL y tema claro/oscuro. Las **notificaciones nativas del navegador** y el flujo **Spotify OAuth 2.0** requieren HTTPS con dominio propio (se puede añadir Caddy o Nginx + Certbot delante del puerto 80/443).
* **Cambio de IP tras detener/iniciar EC2:** Si detienes y vuelves a encender la instancia sin una Elastic IP, AWS asignará una nueva IP pública. Actualiza `FRONTEND_URL` y `CORS_ORIGINS` en `.env` (o re-ejecuta con cuidado solo esas dos líneas) y reinicia el backend:
  ```bash
  docker compose -f docker-compose.prod.yml up -d backend
  ```
* **Limpieza de recursos (control de costos):** Una vez finalizada la evaluación o demostración, puedes eliminar los recursos desde PowerShell para evitar cobros inesperados:
  ```powershell
  aws ec2 terminate-instances --instance-ids $INSTANCE_ID
  aws ec2 wait instance-terminated --instance-ids $INSTANCE_ID
  aws ec2 delete-security-group --group-id $SG_ID
  aws ec2 delete-key-pair --key-name llave-adip
  ```
