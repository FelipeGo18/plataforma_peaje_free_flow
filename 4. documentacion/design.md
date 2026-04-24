# Sistema de Diseño UI: "Industrial Highway"

Este documento define las reglas de diseño visual para la plataforma de Peaje Free-Flow. Se aleja deliberadamente de los estándares "limpios/corporativos" o estéticas genéricas de software (degradados, bordes ultra-redondeados y fondos blancos).

En su lugar, adoptamos una estética **utilitaria, plana y de alto contraste**, inspirada en la infraestructura vial, paneles de control industriales y terminales de información.

---

## 1. Paleta de Colores (Asphalt & Blaze)

Se prohíbe el uso de amarillos y azules en la plataforma. El color primario es **naranja construcción**, inspirado en conos viales y señalización de obra. El sistema soporta **dos modos de tema**: oscuro (por defecto para operadores) y claro (disponible para clientes). El tema se controla a nivel global con CSS custom properties (variables) y la clase `dark` en el `<html>`.

### 1.1 Tema Oscuro (Por Defecto) — "Asfalto Nocturno"

Diseñado para reducir la fatiga visual de operadores en turnos largos. Se evita el blanco puro.

| Token (CSS Variable) | Rol | Valor Hex | Tailwind Equiv. | Nota |
|---|---|---|---|---|
| `--background` | Fondo principal de la app | `#171717` | Neutral-900 | Gris casi negro, mate |
| `--surface` | Paneles, tarjetas, tablas | `#262626` | Neutral-800 | Diferencia áreas sin sombras |
| `--surface-elevated` | Elementos elevados (modales, dropdowns) | `#333333` | ~Neutral-750 | Un paso más claro que surface |
| `--border` | Líneas divisorias, bordes | `#404040` | Neutral-700 | Línea sólida 1px, siempre |
| `--border-subtle` | Bordes internos, separadores secundarios | `#333333` | ~Neutral-750 | Menos prominente |
| `--text-primary` | Texto principal (cuerpo, títulos) | `#E5E5E5` | Neutral-200 | No blanco puro |
| `--text-secondary` | Etiquetas, metadatos, placeholders | `#A3A3A3` | Neutral-400 | — |
| `--text-muted` | Texto deshabilitado o terciario | `#737373` | Neutral-500 | — |
| `--primary` | Botones principales, acentos, highlights | `#EA580C` | Orange-600 | Naranja construcción / cono vial |
| `--primary-hover` | Hover de botón primario | `#F97316` | Orange-500 | — |
| `--primary-foreground` | Texto sobre fondo primario | `#FFFFFF` | White | — |
| `--success` | Tránsito válido, pago exitoso | `#22C55E` | Green-500 | Plano, sin brillo |
| `--error` | Infracción, error, saldo insuficiente | `#EF4444` | Red-500 | Rojo semáforo |
| `--warning` | Alertas de saldo bajo, mantenimiento | `#D97706` | Amber-600 | Ámbar, distinto del primario |
| `--info` | Información neutral, tooltips | `#6B7280` | Gray-500 | — |

### 1.2 Tema Claro — "Concreto Diurno"

Diseñado para el portal del cliente y uso en dispositivos móviles en exteriores. Mantiene la identidad industrial pero con fondos claros y legibles al sol.

| Token (CSS Variable) | Rol | Valor Hex | Tailwind Equiv. | Nota |
|---|---|---|---|---|
| `--background` | Fondo principal de la app | `#F5F5F4` | Stone-100 | Gris cálido, no blanco puro |
| `--surface` | Paneles, tarjetas, tablas | `#FFFFFF` | White | Blanco limpio para tarjetas |
| `--surface-elevated` | Modales, dropdowns | `#FFFFFF` | White | Con borde para distinguir |
| `--border` | Líneas divisorias, bordes | `#D4D4D4` | Neutral-300 | — |
| `--border-subtle` | Bordes secundarios | `#E5E5E5` | Neutral-200 | — |
| `--text-primary` | Texto principal | `#1C1917` | Stone-900 | Casi negro, no puro |
| `--text-secondary` | Etiquetas, metadatos | `#57534E` | Stone-600 | — |
| `--text-muted` | Texto deshabilitado | `#A8A29E` | Stone-400 | — |
| `--primary` | Botones principales, acentos | `#C2410C` | Orange-700 | Naranja más oscuro para contraste WCAG en fondo claro |
| `--primary-hover` | Hover de botón primario | `#9A3412` | Orange-800 | — |
| `--primary-foreground` | Texto sobre fondo primario | `#FFFFFF` | White | — |
| `--success` | Tránsito válido | `#16A34A` | Green-600 | Un tono más oscuro para contraste |
| `--error` | Infracción, error | `#DC2626` | Red-600 | — |
| `--warning` | Alertas | `#B45309` | Amber-700 | Ámbar oscuro, distinto del primario |
| `--info` | Información neutral | `#6B7280` | Gray-500 | — |

### 1.3 Reglas de Uso de Temas

1.  **Tema por defecto según rol:** Los portales de Operador y SuperAdmin cargan en tema **oscuro** por defecto. El portal de Cliente carga en tema **claro** por defecto.
2.  **Toggle manual:** Todos los roles pueden cambiar de tema con un toggle en la barra superior. La preferencia se almacena en `localStorage`.
3.  **Respetar `prefers-color-scheme`:** Si el usuario no tiene preferencia guardada, se respeta la configuración del sistema operativo.
4.  **Nunca usar valores hex directos en componentes.** Todo debe referirse a las CSS variables (`var(--background)`, `var(--primary)`, etc.) para que el cambio de tema sea automático.
5.  **Contraste mínimo WCAG AA:** Todos los textos deben cumplir ratio de contraste 4.5:1 contra su fondo. El naranja primario se ajusta por tema (`Orange-600` en dark, `Orange-700` en light) para garantizar esto.

---

## 2. Reglas Estrictas de Geometría y Estilos

Para mantener un aspecto profesional, serio e industrial, se deben cumplir las siguientes reglas al maquetar componentes:

1.  **Cero Degradados (No Gradients):** Prohibidos en fondos, botones o textos. Todo color debe ser sólido y mate.
2.  **Cero Sombras Suaves en Dark Mode:** Prohibido el uso de `shadow-md` o `shadow-lg` en tema oscuro. La separación entre elementos se logra estrictamente mediante cambio de color de fondo y borde sólido de 1px.
3.  **Sombras mínimas en Light Mode:** Se permite `shadow-sm` (1-2px) únicamente en tarjetas y modales del tema claro para reforzar la jerarquía visual en fondos claros. Prohibido `shadow-lg` o superior.
4.  **Bordes Afilados:** Se utilizará un radio de borde mínimo o nulo. Las tarjetas y botones serán `rounded-none` (cuadrados perfectos) o máximo `rounded-sm` (2px). Prohibido el estilo "píldora" (`rounded-full`).
5.  **Cero Viñetas (Bullets) en Tarjetas:** Para listar información (ej: datos de un vehículo), jamás usar listas con puntos. Se usará un diseño de pares `Clave: Valor`, alineados en formato de grilla (Grid) o tabla técnica.

---

## 3. Tipografía

Dado que es un sistema donde la precisión de los datos (matrículas, montos, fechas) es crítica:

*   **Tipografía de Interfaz (Sans-Serif):** `Space Grotesk` o `Inter`. Una fuente sans-serif geométrica para títulos y menús. Transmite precisión técnica.
*   **Tipografía de Datos (Monospace):** `JetBrains Mono` o `Roboto Mono`. **Obligatorio** para mostrar las placas de los vehículos, identificadores de transacción (UUID), fechas, horas y valores monetarios. Garantiza que una letra 'O' no se confunda con un cero '0'.

---

## 4. Estructura de Componentes Clave

> Todos los ejemplos usan las CSS variables. Nunca colores hardcodeados.

### Tarjeta de Vehículo (Vehicle Card)

En lugar de una "card" con texto flotante, se diseñará como un bloque técnico.

*   **Estructura Visual:**
    *   Fondo `var(--surface)`, borde `1px solid var(--border)`.
    *   **Cabecera:** Ocupa todo el ancho. Fondo `var(--primary)` con la patente escrita en Monospace color `var(--primary-foreground)`.
    *   **Cuerpo (Grid de Datos):** Dos columnas.
        *   Izquierda: Foto recortada de la placa (bordes cuadrados).
        *   Derecha: Metadatos. `Tipo`, `Confianza OCR`, `Hora`.
    *   **Regla de Texto:** Las etiquetas (ej. "TIPO:") en tamaño pequeño, color `var(--text-secondary)`, uppercase. Los valores en tamaño normal, color `var(--text-primary)`.

### Tablas de Datos (DataGrid)

*   Las tablas ocuparán el 100% del ancho del contenedor.
*   Sin bordes exteriores redondeados.
*   Líneas horizontales entre filas: `1px solid var(--border)`.
*   Cabeceras de tabla en color de fondo `var(--surface)` con texto en mayúsculas, color `var(--text-secondary)`, font-bold.
*   Efecto hover en filas: fondo `var(--surface-elevated)` con 50% opacidad.

### Botones

*   **Primario:** Fondo plano `var(--primary)`, texto `var(--primary-foreground)`, font-bold. Hover: `var(--primary-hover)`. Sin transición suavizada, cambio de estado instantáneo.
*   **Secundario:** Fondo transparente, borde `1px solid var(--border)`, texto `var(--text-primary)`. Hover: fondo `var(--surface-elevated)`.
*   **Destructivo:** Fondo `var(--error)`, texto blanco. Para acciones como eliminar, reportar infracción.

---

## 5. Animaciones y Movimiento (Lenis + GSAP)

La plataforma usa **Lenis** para smooth scroll y **GSAP** (con ScrollTrigger) para animaciones de entrada y micro-interacciones. La regla fundamental es: **a mayor frecuencia de uso de una vista, menor animación.**

### 5.1 Librerías

| Librería | Propósito | Versión |
|----------|-----------|---------|
| **Lenis** (`lenis`) | Smooth scroll normalizado entre dispositivos (mouse, trackpad, touch) | Última estable |
| **GSAP** (`gsap`) | Animaciones de entrada, scroll-triggered reveals, count-up de números, transiciones de estado | Última estable |
| **GSAP ScrollTrigger** (plugin) | Animaciones vinculadas al scroll (fade-in de secciones, parallax sutil) | Incluido con GSAP |

### 5.2 Mapa de Animaciones por Zona

| Zona | Lenis (Smooth Scroll) | GSAP ScrollTrigger | GSAP Micro-transiciones | CSS Transitions |
|------|----------------------|--------------------|-----------------------|-----------------|
| **Landing page** (`/`) | ✅ Sí | ✅ Sí — Fade-in + translateY de secciones al scroll | ✅ Sí — Count-up de estadísticas, stagger de features | ✅ Sí |
| **Registro** (`/registro`) | ✅ Sí | ❌ No | ✅ Sutil — Transición entre pasos del wizard | ✅ Sí |
| **Portal Cliente** (`/cliente/*`) | ✅ Sí | ❌ No | ✅ Sutil — Count-up del saldo, stagger de tarjetas al cargar (solo primera carga) | ✅ Sí |
| **Back-office Operador** (`/operador/*`) | ❌ **No** | ❌ **No** | ❌ **No** | ✅ Solo hover/focus básicos |
| **Monitoreo en vivo** (`/operador/monitoreo-vivo`) | ❌ **No** | ❌ **No** | ❌ **No** | ✅ Mínimos — Solo estado de conexión |
| **Panel SuperAdmin** (`/sysadmin/*`) | ❌ **No** | ❌ **No** | ❌ **No** | ✅ Solo hover/focus básicos |

### 5.3 Reglas Estrictas de Animación

1.  **Operador y SuperAdmin = Cero animaciones.** Estas vistas son herramientas de trabajo de uso continuo (8+ horas). Cualquier animación compite con la atención, consume GPU que necesita el WebRTC y se vuelve molesta a las 50 repeticiones. Solo se permiten CSS transitions básicas en hover y focus.
2.  **Duración máxima de 300ms** para micro-interacciones (hover, cambio de estado, aparición de elementos). Excepción: la landing page puede usar hasta 600ms en reveals de secciones al scroll.
3.  **Easing:** Usar siempre `ease-out` personalizado (`cubic-bezier(0.23, 1, 0.32, 1)`) para entradas. Nunca `linear` para UI. Nunca `ease-in` (se siente lento).
4.  **No bloquear interacción.** Ninguna animación debe impedir que el usuario haga clic, escriba o navegue. Todas las animaciones deben ser interrumpibles.
5.  **Respetar `prefers-reduced-motion`.** Si el usuario tiene motion reducido en su OS, desactivar Lenis y todas las animaciones GSAP. Mantener solo cambios de opacidad instantáneos como fallback.
6.  **Lenis solo en zonas de cliente.** El smooth scroll NO se activa en las rutas de operador ni de SuperAdmin. El scroll nativo del navegador es más predecible para trabajo intenso con tablas y datos.
7.  **ScrollTrigger solo en la landing.** Las páginas internas del portal del cliente NO usan ScrollTrigger. Los datos deben aparecer inmediatamente, no al hacer scroll.
8.  **Stagger máximo de 5 elementos.** Si hay más de 5 items (ej: una lista de vehículos), solo los primeros 5 se animan con stagger. El resto aparece inmediatamente. Delay entre items: 50ms.
9.  **Count-up solo para números clave.** El efecto de conteo animado se limita a: saldo del usuario, total de ingresos del día, y estadísticas de la landing. No se usa en tablas ni en datos de detalle.
10. **Sin GSAP en el feed de tránsitos en tiempo real.** Los nuevos tránsitos que llegan por SignalR al operador aparecen instantáneamente. La animación de entrada se hace con una CSS transition de opacidad de máximo 150ms, no con GSAP.

### 5.4 Animaciones Específicas Permitidas

#### Landing Page (`/`)
*   **Hero:** Texto y CTA aparecen con fade-in + translateY(20px) al cargar. Duración: 400ms. Easing: `cubic-bezier(0.23, 1, 0.32, 1)`.
*   **Secciones:** Cada sección aparece con fade-in + translateY(30px) al entrar al viewport (ScrollTrigger, `start: "top 85%"`). Duración: 500ms.
*   **Estadísticas:** Los números hacen count-up desde 0 al entrar al viewport. Duración: 1.5s. Easing: `power2.out`.
*   **Features:** Stagger de tarjetas de características. Delay: 80ms entre cada una.

#### Portal Cliente (`/cliente/*`)
*   **Dashboard — Saldo:** Count-up del número de saldo al cargar la página. Duración: 800ms.
*   **Dashboard — Tarjetas de resumen:** Stagger de las 3 tarjetas (últimos tránsitos, alertas, saldo). Delay: 60ms.
*   **Wizard de registro:** Transición entre pasos con un slide horizontal (translateX). Duración: 250ms.
*   **Historial:** Los datos de la tabla aparecen instantáneamente. Sin animación.
*   **Modales (evidencia, DEE):** Entrada con `opacity: 0 → 1` + `scale(0.97) → scale(1)`. Duración: 200ms.

#### Operador y SuperAdmin
*   **Ninguna animación GSAP ni Lenis.**
*   Solo se permiten: CSS `transition` en hover de botones (150ms), cambio de color en focus de inputs, y el indicador de estado de conexión del hardware (un dot que cambia de color).
