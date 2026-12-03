# ADIP — *Application Developed to Increase Productivity*

---

## 🎯 Misión

Empoderar a estudiantes, creadores y profesionales con una herramienta digital minimalista, libre de fricciones y centrada en el ser humano, que transforme la gestión del tiempo en un hábito sostenible. **ADIP** busca eliminar la fatiga mental y la procrastinación mediante ciclos estructurados de enfoque profundo y descanso consciente, permitiendo que cada usuario recupere el control de su atención y maximice su potencial diario.

---

## 🧩 Resolución del Problema

### El Problema Actual
En un entorno digital saturado de notificaciones, multitarea constante y aplicaciones de productividad excesivamente complejas, las personas sufren de **fragmentación de la atención**. Muchas herramientas actuales requieren tanto tiempo de configuración y mantenimiento que terminan convirtiéndose en una fuente adicional de estrés y procrastinación en lugar de facilitar el trabajo real.

### Cómo ADIP lo Resuelve
1. **Simplicidad Radical (Cero Fricción):** Interfaz amigable e intuitiva que permite iniciar una sesión de estudio o trabajo en un solo clic, eliminando curvas de aprendizaje innecesarias.
2. **Estructura Basada en Ciencia (Metodología Pomodoro):** Divide las jornadas abrumadoras en bloques manejables de concentración (*Enfoque*) intercalados con pausas reparadoras (*Descanso Corto/Largo*), previniendo el agotamiento cognitivo (*burnout*).
3. **Claridad de Objetivos:** Al vincular directamente una lista de tareas sencilla con los ciclos de tiempo, el usuario no solo mide *cuánto* tiempo trabaja, sino *en qué* está avanzando realmente.
4. **Diseño Adaptativo y Sensorial:** Retroalimentación visual mediante cambios sutiles de color según el estado mental requerido (concentración vs. relajación) y alertas auditivas no intrusivas que respetan el flujo de trabajo.

---

## 💡 Slogan

> **"Tu ritmo. Tu enfoque. Tu productividad."**

*(Alternativas secundarias según contexto de uso)*:
* **Propósito / Valor:** *"Enfoque sin fricción, resultados con intención."*
* **Para estudiantes:** *"Domina tu tiempo, conquista tus metas."*

---

## 🎨 Concepto y Diseño de Logotipo

### Concepto Visual
El logotipo de **ADIP** fusiona dos elementos clave:
1. **Un anillo de progreso temporal (Cronómetro/Ciclo Pomodoro):** Representa la continuidad del tiempo y los bloques de 25 minutos en movimiento.
2. **Un núcleo o chispa central (El "Punto de Enfoque"):** Simboliza la concentración absoluta y la claridad mental en el momento presente.

### Propuesta Vectorial (SVG Listo para Usar)
El logotipo ya está guardado y listo para usarse en [`public/favicon.svg`](../public/favicon.svg):

![Logotipo ADIP](../public/favicon.svg)

<details>
<summary>Ver código SVG</summary>

```svg
<svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
  <!-- Fondo redondeado moderno -->
  <rect width="120" height="120" rx="28" fill="#1E1B4B"/>
  
  <!-- Anillo base sutil (Ciclo completo) -->
  <circle cx="60" cy="60" r="36" stroke="#4338CA" stroke-width="8" stroke-opacity="0.35"/>
  
  <!-- Arco de progreso activo (Bloque Pomodoro) -->
  <path d="M60 24C79.8823 24 96 40.1177 96 60C96 79.8823 79.8823 96 60 96C44.5 96 31.28 86.2 26.25 72.5" 
        stroke="url(#adip_gradient)" stroke-width="8" stroke-linecap="round"/>
  
  <!-- Núcleo de Enfoque (Estrella/Chispa minimalista en forma de 'A' abstracta) -->
  <path d="M60 43L71 71H64.5L60 59L55.5 71H49L60 43Z" fill="#F8FAFC"/>
  <circle cx="60" cy="76" r="3" fill="#F97316"/>

  <!-- Definición de degradado energético -->
  <defs>
    <linearGradient id="adip_gradient" x1="26" y1="24" x2="96" y2="96" gradientUnits="userSpaceOnUse">
      <stop stop-color="#F97316"/> <!-- Naranja Terracota: Energía y Enfoque -->
      <stop offset="1" stop-color="#EC4899"/> <!-- Acento dinámico -->
    </linearGradient>
  </defs>
</svg>
```

</details>

### Paleta de Identidad de Marca
* **Índigo Profundo (`#1E1B4B`):** Transmite calma, seriedad, profundidad intelectual y ausencia de distracciones.
* **Naranja Terracota (`#F97316`):** Evoca energía, acción inmediata y calidez (ideal para los estados activos de Pomodoro).
* **Verde Salvia (`#10B981`):** Reservado para los estados de descanso, promoviendo la recuperación visual y mental.
* **Tipografía Recomendada:** *Plus Jakarta Sans* o *Inter* en peso **Bold / SemiBold** en minúsculas estilizadas (`adip`) o mayúsculas limpias (`ADIP`) con un ligero espaciado entre letras (`tracking-wider`).