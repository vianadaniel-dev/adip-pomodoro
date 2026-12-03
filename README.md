# ADIP — Application Developed to Increase Productivity

> **Tu ritmo. Tu enfoque. Tu productividad.**

ADIP es una aplicación web minimalista de productividad personal diseñada para gestionar sesiones de estudio y trabajo profundo mediante la metodología Pomodoro, integrando seguimiento de tareas y métricas diarias sin fricción.

## Documentación del Proyecto
- [Visión de Producto, Misión e Identidad Visual (SVG)](./docs/ADIP_PRODUCT_VISION.md)

## Características Principales
- **Motor Pomodoro de Alta Precisión:** Temporizador basado en marcas de tiempo reales (`Date.now()` vs `targetEndTime`) para evitar desviaciones en segundo plano, con título dinámico en la pestaña (`document.title`).
- **Ciclos Automáticos y Personalización:** Duraciones configurables de *Enfoque*, *Descanso Corto* y *Descanso Largo*, intervalo personalizable y auto-inicio opcional.
- **Gestor de Tareas Vinculado:** Crea, edita, elimina y completa tareas asignando bloques estimados y vinculando una **Tarea Activa** que suma progreso automáticamente al completar cada Pomodoro.
- **Alertas Sensoriales:** Campana armónica generada con Web Audio API (sin archivos externos y con control de volumen/silencio) más soporte para notificaciones de escritorio (`Notification API`).
- **Estadísticas Diarias:** Conteo de Pomodoros completados y minutos de enfoque acumulados en el día, con reinicio automático al cambiar de fecha.
- **Interfaz Adaptativa:** Paleta dinámica según el estado (*Enfoque*, *Descanso Corto*, *Descanso Largo*), anillo de progreso SVG con tipografía `tabular-nums` y modo oscuro/claro automático o manual.

## Stack Tecnológico
- **Frontend:** React 18 + TypeScript + Vite
- **Estilos:** Tailwind CSS + Lucide Icons
- **Persistencia:** `localStorage`
- **Despliegue:** Vercel (`vercel.json`) · Netlify (`netlify.toml`) · Docker (`Dockerfile` + `nginx.conf`)

## Estructura del Proyecto
```text
adip-pomodoro/
├── docs/ADIP_PRODUCT_VISION.md
├── public/favicon.svg
├── src/
│   ├── components/
│   │   ├── DailyStats.tsx
│   │   ├── Header.tsx
│   │   ├── ModeSelector.tsx
│   │   ├── SettingsModal.tsx
│   │   ├── TaskList.tsx
│   │   └── TimerDisplay.tsx
│   ├── hooks/
│   │   ├── useLocalStorage.ts
│   │   ├── usePomodoro.ts
│   │   ├── useTasks.ts
│   │   └── useTheme.ts
│   ├── types/pomodoro.ts
│   ├── utils/
│   │   ├── notifications.ts
│   │   ├── sound.ts
│   │   └── time.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── Dockerfile
├── nginx.conf
├── netlify.toml
└── vercel.json
```

## Inicio Rápido

### Desarrollo local
```bash
npm install
npm run dev
```

### Verificación y build de producción
```bash
npm run lint
npm run build
npm run preview
```

### Despliegue con Docker (Nginx)
```bash
docker build -t adip-pomodoro .
docker run -d -p 8080:80 --name adip adip-pomodoro
```
Luego abre `http://localhost:8080`.

### Despliegue en Vercel / Netlify
- **Vercel:** Importa el repositorio o ejecuta `npx vercel --prod` (usa `vercel.json` automáticamente).
- **Netlify:** Conecta el repositorio o ejecuta `npx netlify deploy --prod` (usa `netlify.toml` automáticamente).
