#!/bin/bash
# ==============================================================================
# ADIP Pomodoro — AWS EC2 User Data (Ubuntu 24.04 LTS)
# Aprovisiona 2 GB de memoria Swap, Docker Engine, Docker Compose y Git.
# ==============================================================================
set -euo pipefail

echo "[ADIP Setup] Iniciando aprovisionamiento de instancia EC2..."

# 1. Memoria Swap de 2 GB (evita OOM en t2.micro / t3.micro al compilar imágenes)
if [ ! -f /swapfile ]; then
  echo "[ADIP Setup] Creando archivo Swap de 2 GB..."
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  if ! grep -q '/swapfile' /etc/fstab; then
    echo '/swapfile none swap sw 0 0' >> /etc/fstab
  fi
fi

# 2. Paquetes base y repositorio oficial de Docker
echo "[ADIP Setup] Instalando dependencias y Docker Engine..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y ca-certificates curl git openssl

install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc

ARCH="$(dpkg --print-architecture)"
CODENAME="$(. /etc/os-release && echo "${VERSION_CODENAME}")"
echo "deb [arch=${ARCH} signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${CODENAME} stable" \
  > /etc/apt/sources.list.d/docker.list

apt-get update -y
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# 3. Permisos de usuario y arranque del servicio
usermod -aG docker ubuntu
systemctl enable docker
systemctl start docker

echo "[ADIP Setup] Aprovisionamiento completado correctamente."
docker --version
docker compose version
