# ADIP — Application Developed to Increase Productivity

> **Tu ritmo. Tu enfoque. Tu productividad.**

ADIP es una plataforma web Full-Stack minimalista de productividad personal basada en la metodología Pomodoro, con cuentas de usuario seguras (JWT + bcrypt), persistencia en PostgreSQL, gestor de tareas vinculado al temporizador e integración modular con **Spotify** (estilo Waze) para controlar música de enfoque sin distracciones.

## Documentación de Producto y Despliegue
- [Visión de Producto, Misión e Identidad Visual (SVG)](./docs/ADIP_PRODUCT_VISION.md)
- [Guía de Despliegue Automatizado en AWS EC2 con Docker](./docs/DEPLOY_AWS_EC2.md)

## Arquitectura del Monorepo

```text
adip-pomodoro/
├── backend/                          # API REST (Node.js + Express + TypeScript + PostgreSQL)
│   ├── src/
│   │   ├── config/env.ts             # Variables de entorno tipadas
│   │   ├── db/
│   │   │   ├── pool.ts               # Pool de conexiones PostgreSQL
│   │   │   ├── schema.sql            # Tablas: users, tasks, pomodoro_sessions, spotify_tokens
│   │   │   └── migrate.ts            # Ejecutor automático de migraciones
│   │   ├── middleware/
│   │   │   ├── auth.ts               # Middleware JWT Bearer
│   │   │   └── errorHandler.ts       # Manejo centralizado de errores y Zod
│   │   ├── routes/
│   │   │   ├── auth.routes.ts        # POST /register, POST /login, GET /me, PATCH /settings
│   │   │   ├── tasks.routes.ts       # CRUD de tareas por usuario
│   │   │   ├── sessions.routes.ts    # Registro de bloques Pomodoro y estadísticas diarias
│   │   │   └── spotify.routes.ts     # OAuth 2.0 + proxy de reproducción y playlists
│   │   ├── services/spotifyService.ts# Flujo OAuth, refresco automático de tokens y Web API
│   │   ├── types/models.ts
│   │   ├── app.ts
│   │   └── index.ts
│   ├── Dockerfile                    # Multi-stage producción
│   └── .env.example
├── frontend/                         # SPA (React 18 + Vite + TypeScript + CSS Modular)
│   ├── public/favicon.svg            # Logotipo SVG oficial de ADIP
│   ├── src/
│   │   ├── components/
│   │   │   ├── AdipLogo.tsx
│   │   │   ├── AuthView.tsx          # Pantallas de Inicio de Sesión y Registro
│   │   │   ├── DailyStats.tsx
│   │   │   ├── Header.tsx
│   │   │   ├── ModeSelector.tsx
│   │   │   ├── SettingsModal.tsx
│   │   │   ├── SpotifyPlayer.tsx     # Mini-reproductor modular estilo Waze
│   │   │   ├── TaskList.tsx
│   │   │   └── TimerDisplay.tsx
│   │   ├── context/AuthContext.tsx
│   │   ├── hooks/
│   │   │   ├── usePomodoro.ts
│   │   │   ├── useSpotify.ts
│   │   │   ├── useTasks.ts
│   │   │   └── useTheme.ts
│   │   ├── services/api.ts           # Cliente HTTP usando VITE_API_URL
│   │   ├── styles/
│   │   │   ├── variables.css         # Paleta oficial ADIP en variables CSS
│   │   │   ├── base.css
│   │   │   ├── index.css
│   │   │   └── components/           # CSS modular por componente
│   │   ├── types/pomodoro.ts
│   │   └── utils/
│   ├── Dockerfile                    # Multi-stage (Vite -> Nginx)
│   ├── nginx.conf                    # SPA + reverse proxy /api -> backend:4000
│   ├── vercel.json
│   └── .env.example
├── docs/
│   ├── ADIP_PRODUCT_VISION.md
│   └── DEPLOY_AWS_EC2.md             # Guía completa de despliegue en AWS EC2 + Docker
├── scripts/
│   ├── setup-docker.sh               # User Data EC2 (Swap 2GB + Docker + Compose + Git)
│   ├── init-prod-env.sh              # Generador seguro de .env de producción (JWT >= 32 chars)
│   ├── deploy-update.sh              # Pull, build y verificación de /api/health en EC2
│   ├── smoke-test.ps1                # Prueba E2E automatizada desde Windows PowerShell
│   └── smoke-test.sh                 # Prueba E2E automatizada desde Linux/EC2
├── docker-compose.yml                # PostgreSQL local para desarrollo
├── docker-compose.prod.yml           # Stack completo para AWS EC2 (Frontend+Nginx, Backend, PG)
├── .env.example
└── package.json                      # Scripts raíz del monorepo
```

## Paleta de Identidad de Marca (Centralizada en `frontend/src/styles/variables.css`)
- **Índigo Profundo:** `#1E1B4B` (`--adip-indigo-deep`) y `#4338CA` (`--adip-indigo-ring`)
- **Naranja Terracota (Enfoque):** `#F97316` (`--adip-terracotta`) / `#EA580C` (`--adip-terracotta-hover`)
- **Verde Salvia (Descanso Corto):** `#10B981` (`--adip-sage`) / `#059669` (`--adip-sage-hover`)
- **Azul Cielo (Descanso Largo):** `#0EA5E9` (`--adip-sky`) / `#0284C7` (`--adip-sky-hover`)
- **Fondos Oscuros:** `#0B0A1A` (Enfoque), `#071512` (Descanso Corto), `#08121E` (Descanso Largo)

---

## Ejecución en Local

### Requisitos previos
- Node.js 20+ y npm
- PostgreSQL 15+ (local o mediante Docker)

### 1. Configurar variables de entorno
Copia las plantillas si aún no tienes archivos `.env`:
```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### 2. Levantar PostgreSQL local (opcional con Docker)
```bash
docker compose up -d
```
*(Si ya usas PostgreSQL local, asegúrate de crear la base de datos indicada en `DATABASE_URL`.)*

### 3. Instalar dependencias
```bash
npm run install:all
```

### 4. Iniciar Backend y Frontend en modo desarrollo
En dos terminales:
```bash
# Terminal 1 — Backend (http://localhost:4000)
npm run dev:backend

# Terminal 2 — Frontend (http://localhost:5173 con proxy automático a /api)
npm run dev:frontend
```
Al iniciar el backend, las tablas (`users`, `tasks`, `pomodoro_sessions`, `spotify_tokens`) se crean automáticamente.

### 5. Configurar Spotify OAuth 2.0 (Opcional)
1. Crea una app en [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
2. Agrega como **Redirect URI**:
   - Local: `http://localhost:4000/api/spotify/callback`
   - Producción (EC2): `https://tu-dominio.com/api/spotify/callback`
3. Copia el **Client ID** y **Client Secret** en `SPOTIFY_CLIENT_ID` y `SPOTIFY_CLIENT_SECRET` dentro de `backend/.env` (o `.env` raíz en Docker).

### Verificación de compilación y linting
```bash
npm run lint
npm run build
```

---

## Despliegue en Producción

### Opción A: AWS EC2 con Docker Compose + Nginx (Recomendado Full-Stack)
Consulta el manual paso a paso con AWS CLI desde PowerShell en [docs/DEPLOY_AWS_EC2.md](./docs/DEPLOY_AWS_EC2.md). En resumen, dentro de tu instancia EC2:
1. Clona el repositorio y genera el archivo `.env` de producción con secretos seguros:
   ```bash
   bash scripts/init-prod-env.sh
   ```
2. Construye, levanta el stack y verifica el estado de salud automáticamente:
   ```bash
   bash scripts/deploy-update.sh --no-pull
   ```
3. Ejecuta la verificación End-to-End (Frontend, `/api/health`, Auth JWT, CRUD de tareas y transacción ACID):
   ```bash
   bash scripts/smoke-test.sh http://127.0.0.1
   ```
   *(Desde Windows PowerShell puedes ejecutar `.\scripts\smoke-test.ps1 -BaseUrl http://<IP_EC2>`.)*

Los datos de PostgreSQL persisten en el volumen Docker `adip_postgres_data`.

### Opción B: Frontend en Vercel + Backend en AWS EC2 / Render / Railway
1. Despliega el servicio `backend/` (con PostgreSQL) y obtén su URL HTTPS pública (ej. `https://api.tudominio.com`).
2. En el backend configura:
   - `FRONTEND_URL=https://tu-app.vercel.app`
   - `CORS_ORIGINS=https://tu-app.vercel.app`
   - `SPOTIFY_REDIRECT_URI=https://api.tudominio.com/api/spotify/callback`
3. En **Vercel**, importa el repositorio configurando:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite` (detectado automáticamente por `frontend/vercel.json`)
   - **Environment Variable:** `VITE_API_URL=https://api.tudominio.com`
4. Despliega con `vercel --prod` o mediante integración continua con Git.
