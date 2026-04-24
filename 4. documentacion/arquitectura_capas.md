# Arquitectura por Capas: Responsabilidades

Este documento define las responsabilidades específicas de cada una de las tres capas del sistema de Peaje Free-Flow, sus límites y los contratos de comunicación entre ellas.

---

## Diagrama General

```mermaid
graph TB
    subgraph EDGE["CAPA 1 — Sistema de Detección (Jetson)"]
        CAM["Cámaras LPR (frontal + trasera)"]
        OCR["Motor OCR / ANPR"]
        RFID["Lector UHF RFID (Yanzeo)"]
        EDGE_DB["Cola local (SQLite / buffer offline)"]
        CAM --> OCR
        OCR --> EDGE_DB
        RFID --> EDGE_DB
    end

    subgraph BACKEND["CAPA 2 — Backend (.NET)"]
        API["API REST (Controllers)"]
        SIGNALR["Hub SignalR (Tiempo Real)"]
        MEDIA["MediaMTX (Proxy de Video)"]
        BL["Lógica de Negocio (Cobro, Infracciones, Dedup)"]
        DB["Base de Datos Principal"]
        QUEUE["Cola de Mensajes"]
        EXT["Integraciones Externas"]
        API --> BL
        SIGNALR --> BL
        BL --> DB
        BL --> QUEUE
        QUEUE --> EXT
    end

    subgraph FRONTEND["CAPA 3 — Frontend (React + TypeScript)"]
        UI["Interfaz Web (ShadCN + Tailwind)"]
        WEBRTC["Reproductor Video WebRTC"]
        SRHUB["Cliente SignalR"]
    end

    EDGE_DB -->|"HTTP POST /api/transitos (JSON)"| API
    CAM -->|"Stream RTSP"| MEDIA
    MEDIA -->|"WebRTC (SDP/ICE)"| WEBRTC
    SIGNALR <-->|"WebSocket"| SRHUB
    UI -->|"HTTP REST"| API
```

---

## Capa 1: Sistema de Detección (Nvidia Jetson — Edge)

**Ubicación:** Físicamente en el pórtico del peaje.
**Hardware:** Nvidia Jetson (Orin Nano / AGX Xavier) + Antena UHF RFID Yanzeo (prototipo).

### Responsabilidades

| # | Responsabilidad | Detalle |
|---|----------------|---------|
| 1 | **Captura de imágenes** | Controlar las cámaras LPR (frontal y trasera). Activar captura cuando los sensores de presencia detectan un vehículo. Operación a velocidades de hasta 130 km/h. |
| 2 | **Reconocimiento de placa (OCR)** | Ejecutar el motor ANPR/OCR localmente en la GPU de la Jetson. Extraer los caracteres alfanuméricos de la matrícula colombiana. Generar un score de confianza por lectura. |
| 3 | **Clasificación vehicular** | Determinar la categoría del vehículo (I a VII) usando visión por computadora o sensores auxiliares (laser/lidar de perfil). |
| 4 | **Lectura de TAG UHF RFID** | Comunicarse con la antena UHF RFID Yanzeo conectada a la Jetson (vía USB/Serial). Extraer el EPC (Electronic Product Code) del TAG y mapear el código al intermediario correspondiente (GoPass, FacilPass, FlyPass, Copiloto). |
| 5 | **Streaming de video** | Enviar el flujo de video RTSP de las cámaras hacia el backend (MediaMTX) para que los operadores puedan monitorear en vivo. |
| 6 | **Generación del evento de tránsito** | Empaquetar toda la información de un tránsito (placa detectada, score OCR, categoría, TAG si aplica, imágenes, timestamp) en un objeto JSON estandarizado. |
| 7 | **Operación offline (hasta 4 horas)** | Si pierde conexión con el backend, almacenar los eventos de tránsito en una cola local (SQLite o archivo). Sincronizar automáticamente en orden FIFO al recuperar conectividad. |
| 8 | **Deduplicación local** | Evitar enviar lecturas duplicadas del mismo vehículo dentro de la ventana configurable (30 seg por defecto). Si la cámara lee la misma placa 5 veces en 2 segundos, solo genera 1 evento. |
| 9 | **Health reporting** | Reportar periódicamente al backend el estado de salud: temperatura GPU, estado de cámaras, estado de la antena UHF RFID Yanzeo, uso de disco del buffer offline. |

### Lo que NO hace esta capa

- ❌ No cobra ni procesa pagos
- ❌ No consulta la base de datos de usuarios registrados
- ❌ No decide si es infracción o tránsito válido
- ❌ No genera el DEE (Documento Electrónico Equivalente)
- ❌ No se comunica directamente con el frontend

### Contrato de salida (hacia el Backend)

```json
// POST /api/transitos — Evento de tránsito
{
  "transitoId": "uuid-generado-en-jetson",
  "porticoId": "PORTICO-001",
  "timestamp": "2026-04-23T18:30:00.123Z",
  "placa": {
    "texto": "ABC123",
    "confianza": 0.97,
    "imagenBase64": "...",
    "imagenCompletaBase64": "..."
  },
  "tag": {
    "detectado": true,
    "idTag": "TAG-XXXX-YYYY",
    "intermediario": "GoPass"
  },
  "categoriaVehicular": 1,
  "velocidadKmh": 85,
  "carril": 2
}
```

---

## Capa 2: Backend (.NET)

**Ubicación:** Datacenter / Cloud (Azure, AWS o GCP).
**Framework:** ASP.NET Core (API REST + SignalR).

### Responsabilidades

| # | Responsabilidad | Detalle |
|---|----------------|---------|
| 1 | **Recibir eventos de tránsito** | Endpoint `POST /api/transitos` que recibe el JSON del Jetson. Valida el esquema, verifica autenticidad (API key del pórtico) y lo encola para procesamiento. |
| 2 | **Lógica de cobro (3 capas)** | Ejecutar el flujo de decisión: (1) buscar placa en la BD de usuarios registrados → cobrar; (2) si no hay cuenta, usar el TAG RFID via IP/REV → cobrar; (3) si nada funciona → registrar infracción. |
| 3 | **Deduplicación de cobros** | Verificar que el `transitoId` (UUID) no se haya procesado antes. Aplicar la ventana de deduplicación temporal (mismo vehículo + mismo pórtico + 30 seg). |
| 4 | **Motor de pagos** | Debitar al usuario (tarjeta, PSE, Nequi, Daviplata, saldo prepago). Reintentar con método de respaldo si el principal falla. Gestionar reversa automática en caso de error de reconocimiento. |
| 5 | **Generación del DEE** | Generar el Documento Electrónico Equivalente firmado digitalmente y reportarlo a la DIAN en tiempo real por cada transacción exitosa. |
| 6 | **Gestión de infracciones** | Crear el registro de infracción con evidencia. Enviar reporte al SIMIT. Notificar al propietario registrado en RUNT dentro de las 48 horas. |
| 7 | **Pago posterior manual (72h)** | Gestionar la ventana de 72 horas en la que un usuario puede pagar un tránsito pendiente antes de que escale a infracción formal. |
| 8 | **Notificaciones push en tiempo real (SignalR)** | Emitir eventos a los clientes conectados por WebSocket cada vez que un tránsito se procesa. Esto alimenta el feed en vivo del operador y las notificaciones del cliente. |
| 9 | **Proxy de video (MediaMTX)** | Recibir el stream RTSP del Jetson y re-exponerlo como WebRTC para que el frontend lo consuma con latencia mínima. El backend no procesa el video, solo lo retransmite. |
| 10 | **Interoperabilidad IP/REV (Colpass)** | Integración con los 4 intermediarios TAG. Conciliación de transacciones TAG en ciclos de 24 horas. |
| 11 | **Integración RUNT** | Verificar en tiempo real que las placas registradas sean vigentes y no estén reportadas como robadas. |
| 12 | **Gestión de usuarios y roles (RBAC)** | Autenticación (login + 2FA), autorización basada en roles (cliente, operador, supervisor, autoridad, admin). |
| 13 | **Reportería y conciliación financiera** | Generar reportes diarios/semanales/mensuales para ANI/INVÍAS. Conciliar transacciones LPR vs TAG vs discrepancias. |
| 14 | **Logs de auditoría inmutables** | Registrar quién hizo qué, cuándo y con qué resultado. Retención mínima 5 años. |
| 15 | **Configuración de tarifas** | CRUD de tarifas por categoría vehicular (I-VII) con fecha de vigencia, aprobación por niveles de rol y ajuste IPC anual. |
| 16 | **Health check del hardware** | Recibir y almacenar los reportes de salud del Jetson. Generar alertas de mantenimiento predictivo cuando métricas caigan por debajo de umbrales. |

### Lo que NO hace esta capa

- ❌ No ejecuta el OCR / reconocimiento de placas (eso es del Jetson)
- ❌ No captura imágenes ni controla cámaras
- ❌ No renderiza UI (eso es del frontend)
- ❌ No procesa el video, solo lo retransmite (MediaMTX)

---

## Capa 3: Frontend (React + TypeScript)

**Ubicación:** Navegador del usuario.
**Stack:** React, TypeScript, pnpm, ShadCN UI (Tailwind CSS).

### Responsabilidades

| # | Responsabilidad | Detalle |
|---|----------------|---------|
| 1 | **Renderizado de la UI** | Presentar todas las vistas del sistema según el rol: portal cliente, back-office operador, panel SuperAdmin. Diseño "Industrial Highway" con temas oscuro y claro. |
| 2 | **Autenticación y control de rutas** | Manejar el flujo de login/registro, almacenar tokens JWT, proteger rutas según el rol del usuario autenticado. |
| 3 | **Consumo de API REST** | Comunicarse con el backend para todas las operaciones CRUD: vehículos, métodos de pago, historial, tarifas, usuarios, etc. |
| 4 | **Reproductor de video en vivo (WebRTC)** | Conectarse a MediaMTX y reproducir el stream de la cámara del pórtico con latencia cercana a cero. Componente `LiveVideoPlayer`. |
| 5 | **Feed de tránsitos en tiempo real (SignalR)** | Mantener conexión WebSocket con el hub SignalR del backend. Renderizar animadamente cada nuevo tránsito en la tabla del operador (`RealTimeTollStream`). |
| 6 | **Wizard de registro (5 pasos)** | Asistente guiado: Datos personales → Vehículo (placa) → Verificación RUNT → Método de pago → Confirmación. |
| 7 | **Módulo de pagos pendientes** | Mostrar los tránsitos sin cobrar y permitir el pago manual dentro de las 72 horas. Vista crítica para el cliente. |
| 8 | **Visualización de evidencia** | Modal que muestra la foto completa del vehículo, el recorte de la placa, el score de confianza OCR y metadatos del tránsito. |
| 9 | **Exportación de datos** | Generar descargas en PDF y CSV del historial de tránsitos y reportes financieros. Descarga del DEE individual. |
| 10 | **Gestión de tema (Dark/Light)** | Toggle de tema con persistencia en `localStorage`. Tema por defecto según rol. Respetar `prefers-color-scheme` del OS. |
| 11 | **Estado offline parcial (app/PWA)** | Cachear historial y saldo para mostrar cuando no hay conectividad. Sincronizar automáticamente al recuperar señal. |
| 12 | **Dashboard de health del hardware** | Mostrar el estado de conexión y métricas de salud del Jetson, cámaras y lector RFID para el operador. |

### Lo que NO hace esta capa

- ❌ No procesa pagos directamente (lo delega al backend)
- ❌ No genera el DEE (lo genera el backend, el frontend solo lo descarga)
- ❌ No toma decisiones de negocio (cobro, infracción, dedup)
- ❌ No se comunica directamente con el Jetson
- ❌ No almacena datos sensibles (tarjetas, contraseñas) — solo tokens JWT temporales

---

## Resumen de Comunicación entre Capas

| Origen | Destino | Protocolo | Propósito |
|--------|---------|-----------|-----------|
| Jetson → Backend | `POST /api/transitos` | HTTP REST (JSON) | Enviar evento de tránsito procesado |
| Jetson → Backend | Stream RTSP | RTSP → MediaMTX | Enviar video de cámaras |
| Jetson → Backend | `POST /api/health` | HTTP REST (JSON) | Reportar estado de salud |
| Backend → Frontend | SignalR Hub | WebSocket | Push de tránsitos en tiempo real |
| Backend → Frontend | MediaMTX → WebRTC | WebRTC (SDP/ICE) | Video en vivo al operador |
| Frontend → Backend | API REST | HTTP (JSON + JWT) | CRUD, consultas, acciones |
| Backend → Externos | APIs REST/SOAP | HTTP | RUNT, SIMIT, DIAN, Pasarelas, Colpass |
