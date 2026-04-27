# Arquitectura UI y Navegación del Frontend

Este documento detalla la estructura de páginas (vistas), la navegación y los componentes reutilizables necesarios para construir la plataforma web de peaje Free-Flow. Se ha diseñado basándose en los roles y requerimientos del sistema.

---

## 1. Mapa del Sitio (Navegación por Roles)

El sistema distingue tres experiencias de usuario claramente separadas: el **Cliente** (conductor/flota), el **Operador** (quien monitorea y gestiona el peaje) y el **Administrador del Sistema** (SuperAdmin de la plataforma).

### 1.1 Rutas Públicas (Auth)
*   **`/` (Landing Page):** Información sobre el sistema Free-Flow, beneficios y botón de acción (Call to Action) para registrarse.
*   **`/login`:** Inicio de sesión para Operadores y Clientes (soporta 2FA).
*   **`/registro`:** Asistente (Wizard) de 5 pasos para clientes nuevos (Datos > Vehículo > RUNT > Método de Pago > Confirmación).

### 1.2 Portal del Cliente (Conductores y Flotas)
Rutas protegidas bajo `/cliente/*`
*   **`/cliente/dashboard`:** Vista resumen. Muestra el saldo prepago actual, alertas de pagos pendientes y un widget rápido de los últimos 3 tránsitos.
*   **`/cliente/pagos-pendientes`:** Módulo crítico para el "Pago Posterior Manual" (exigido en requerimientos). Permite pagar peajes no cobrados dentro de la ventana de 72 horas para evitar infracción.
*   **`/cliente/vehiculos`:** Gestión (CRUD) de placas. Permite agregar hasta 5 placas (personas naturales) o 500 (empresas).
*   **`/cliente/metodos-pago`:** Gestión de tarjetas, saldo prepago, enlace a PSE/billeteras.
*   **`/cliente/historial`:** Tabla avanzada con el registro de 24 meses de tránsitos. Permite filtrar por fecha/placa y exportar a PDF/CSV y descargar el Documento Electrónico Equivalente (DEE).
*   **`/cliente/pqr`:** Centro de ayuda para radicar Peticiones, Quejas o Reclamos en caso de errores de lectura de placa.

### 1.3 Back-office Operador (Gestión de Peaje Local)
Rutas protegidas bajo `/operador/*`. El operador es el encargado de administrar un peaje específico (Ej. Peaje Chusacá). Solo tiene acceso a la información y configuración de su punto de control.
*   **`/operador/monitoreo-vivo` (El "Cerebro"):** La vista más tecnológica. Contiene el reproductor de video en vivo (WebRTC) de la cámara y la tabla en tiempo real (WebSockets) que se llena a medida que pasan los autos en su peaje.
*   **`/operador/transacciones`:** Buscador histórico para auditar cobros exclusivos de su estación. Permite a un operador escribir una placa y ver la foto de evidencia.
*   **`/operador/infracciones`:** Dashboard especial para gestionar las evasiones registradas en su peaje.
*   **`/operador/reportes`:** Gráficos financieros y exportación de datos para la ANI/INVÍAS correspondientes a su estación.
*   **`/operador/tarifas`:** Interfaz para que el operador actualice los precios de su estación específica, según la categoría vehicular (I a VII).
*   **`/operador/hardware`:** Panel de "Salud del Sistema" (Health Check). Muestra el estado de la conexión de su propia Jetson, cámaras y lector RFID.

### 1.4 Panel del Administrador del Sistema (Sysadmin / Global)
Rutas protegidas bajo `/sysadmin/*`. Este es el administrador general de la plataforma SaaS (web y sistema completo). Tiene acceso a todos los peajes, todas las concesiones y toda la configuración global.
*   **`/sysadmin/usuarios-staff`:** CRUD avanzado para crear, suspender o cambiar permisos de todos los empleados y asignar operadores a peajes específicos.
*   **`/sysadmin/integraciones`:** Panel técnico para gestionar las credenciales y API Keys del RUNT, SIMIT, Pasarelas de pago y Min. Transporte.
*   **`/sysadmin/auditoria`:** Logs Inmutables globales. Tabla de control donde se registra "quién hizo qué y cuándo" en cualquier parte del sistema.
*   **`/sysadmin/parametros`:** Ajustes globales de la plataforma y del comportamiento del motor LPR (umbrales de confianza OCR, tiempos límite).

---

## 2. Componentes Reutilizables (UI Components)

Para no repetir código, construiremos un "Design System" interno (usando Tailwind CSS). Estos son los componentes clave:

### Componentes de Layout (Estructura)
*   **`Sidebar` y `TopNavbar`:** Menús de navegación adaptables según el rol del usuario (Cliente vs Admin).
*   **`PageHeader`:** Título estandarizado de la página con "breadcrumbs" (migas de pan) y botones de acción principal.
*   **`Card` / `Panel`:** Contenedores básicos con diseño "Glassmorphism" o tarjetas limpias para mostrar información.

### Componentes de Dominio (Específicos del Peaje)
*   **`LiveVideoPlayer`:** El componente encargado de conectarse a MediaMTX vía WebRTC y reproducir el streaming de la cámara del peaje con cero latencia.
*   **`RealTimeTollStream`:** Un componente tipo "Feed" o "Lista" que escucha eventos de SignalR y renderiza animadamente una nueva fila cada vez que recibe un dato.
*   **`VehiclePlateBadge`:** Un componente visual que dibuja la matrícula (Ej: fondo amarillo, letras negras tipo Colombia) para hacerlo muy visual en las tablas.
*   **`TollEvidenceModal`:** Un popup que se abre al hacer clic en una transacción y muestra la foto completa, el recorte de la placa, el score de confianza y la fecha exacta.
*   **`CategoryBadge`:** Etiqueta visual con colores para la categoría vehicular (Ej: Categoría I, Categoría VII).

### Componentes de Datos e Input
*   **`DataTable` / `DataGrid`:** Tabla altamente reutilizable con paginación, filtros de columna, búsqueda y capacidad de exportación a CSV.
*   **`Stepper` (Asistente):** Para el flujo de registro de 5 pasos.
*   **`PaymentMethodWidget`:** Visualizador de la tarjeta o medio de pago, simulando físicamente una tarjeta de crédito o el logo de PSE/Wompi.
*   **`StatWidget`:** Tarjetas pequeñas para el dashboard (Ej: "Ingresos hoy: $5.000.000", "Autos detectados: 1,240").

---

## 3. Flujo Prioritario de Desarrollo

Para no abrumarnos con todas las pantallas, el plan de ataque en el desarrollo del Frontend debería seguir este orden:

1.  **Fase 1 (Infraestructura):** Configurar Tailwind, crear el Layout Principal (Sidebar) y los componentes `Card` y `DataTable`.
2.  **Fase 2 (El Efecto "Wow"):** Desarrollar la vista `/admin/monitoreo-vivo`. Crear el `LiveVideoPlayer` y simular el `RealTimeTollStream` para validar que somos capaces de mostrar cosas en tiempo real.
3.  **Fase 3 (El Cliente):** Desarrollar el flujo de registro (Wizard) y el Dashboard del Cliente, especialmente la vista de `Pagos Pendientes`.
4.  **Fase 4 (Gestión):** Completar las vistas de tablas históricas, reportes y configuración de tarifas.
