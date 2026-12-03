# ADIP — Application Developed to Increase Productivity

> **Enfócate en lo que importa, un bloque a la vez.**

ADIP es una aplicación web minimalista de productividad personal diseñada para gestionar sesiones de estudio y trabajo profundo mediante la metodología Pomodoro, integrando seguimiento de tareas y métricas diarias sin fricción.

## Documentación del Proyecto
- [Visión de Producto, Misión e Identidad Visual (SVG)](./docs/ADIP_PRODUCT_VISION.md)

## Características Principales
- **Motor Pomodoro de Alta Precisión:** Temporizador basado en marcas de tiempo reales (`Date.now()`) para evitar desviaciones en segundo plano.
- **Gestor de Tareas Vinculado:** Asigna bloques estimados a cada tarea y registra el progreso automáticamente al completar cada ciclo.
- **Persistencia Local:** Datos y configuraciones guardados automáticamente en el navegador (`localStorage`) sin necesidad de cuentas ni servidores complejos.
- **Interfaz Adaptativa:** Cambio dinámico de paleta visual según el estado (*Enfoque*, *Descanso Corto*, *Descanso Largo*) y soporte nativo para modo oscuro.

## Stack Tecnológico
- **Frontend:** React + TypeScript + Vite
- **Estilos:** Tailwind CSS + Lucide Icons
- **Despliegue:** Vercel / Netlify / Docker

## Inicio Rápido
*(Esta sección se actualizará una vez generada la estructura base del código)*
```bash
npm install
npm run dev