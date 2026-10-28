# Diagnóstico del Proyecto — Octubre 2026

> Revisión del código en `main` (commit `06ad08e`, 2026-10-22) contra [`reglas_de_negocio.md`](reglas_de_negocio.md). Fecha: 2026-10-27.

Los hallazgos están ordenados por gravedad. Cada uno indica la regla que incumple (`RN-xx`) y dónde está en el código.

## Estado tras la rama `fix/reglas-negocio-seguridad` (2026-10-27)

| Resuelto | Sigue abierto |
|---|---|
| S3 (con modo simulación, ver abajo), S4, S5, S6, S8, S9 (configurable), S10 | **S1, S2: revocar/rotar claves** (acción manual en Supabase) |
| S7: la recarga gratis y el saldo de bienvenida quedan solo en modo simulación (decisión del usuario) | S11: contraseña de la cámara en el script de la Jetson |
| N1–N19 | `HardwareController` sin autenticación (expone IPs internas) |
| `RegistroController` duplicado eliminado | Paquetes con vulnerabilidades conocidas: `System.Security.Cryptography.Pkcs` 10.0.0, `Microsoft.OpenApi` 2.0.0 |
| Ingesta: un solo caso de uso (`TransitosService.ProcesarAsync`) para HTTP y MQTT; `RfidListenerService` apagado por defecto | Edge: `transitoId` y hora de captura en MQTT, buffer offline (fase 4, fuera de este alcance) |
| Frontend sobre SignalR; `DetectionLog` (código muerto) eliminado | PQR sigue yendo directo a Supabase |
| Pruebas de reglas (`1. backend/tests`) y CI (`.github/workflows/ci.yml`) | Lint y tipos del frontend con errores previos (70 y 13): el CI los reporta sin bloquear |

**Modo simulación** (`Simulacion:Habilitada`, por defecto `true`): mantiene la recarga sin pago, el saldo de bienvenida y la ingesta sin clave de pórtico para las pruebas. En producción debe ir en `false`.

**Antes de desplegar** hay que aplicar `1. backend/sql/20261027_reglas_negocio.sql` en Supabase: el código nuevo escribe columnas que esa migración crea.

---

## 1. Seguridad (corregir antes que cualquier otra cosa)

| # | Hallazgo | Dónde | Regla |
|---|---|---|---|
| S1 | **Token de Supabase versionado en git.** `.codex/config.toml` contiene un `SUPABASE_ACCESS_TOKEN` (token de cuenta, da control sobre los proyectos de Supabase). Hay que revocarlo en Supabase, sacar el archivo del repo y agregarlo a `.gitignore`. | `.codex/config.toml` | — |
| S2 | **Clave de Supabase en el historial.** `appsettings.json` con `Supabase:Key` se versionó en el commit `20c7806` (2026-04-29). Aunque se sacó del índice después, sigue en el historial. Rotar la clave. | historial git | — |
| S3 | **Cualquiera puede crear tránsitos y cobrar tarjetas ajenas.** `POST /api/transitos` y `POST /api/transitos/rfid` son anónimos: basta conocer una placa registrada para generar cobros a su dueño. | `FreeFlow.Api/Controllers/Transitos/TransitosController.cs:36,51` | RN-34 |
| S4 | **Escalada de privilegios en el registro.** `POST /api/auth/register` acepta el campo `Rol` del cliente y lo guarda. Cualquiera puede registrarse como operador o administrador. | `FreeFlow.Core/DTOs/Auth/RegisterRequestDto.cs:7`, `FreeFlow.Infrastructure/Services/AuthService.cs:96` | RN-31 |
| S5 | **Gestión de staff y roles sin autenticación.** `RolesController` y `UsuariosController` (staff) no tienen `[Authorize]`: cualquiera puede listar, crear, bloquear o borrar usuarios staff y roles. | `FreeFlow.Api/Controllers/Staff/*.cs` | RN-32 |
| S6 | **No hay autorización por rol en ningún endpoint.** Cualquier cliente autenticado puede editar tarifas (`POST/PUT /api/tarifas`), cambiar estados de infracciones (`PATCH /api/infracciones/{id}/estado`), ver los tránsitos de todos (`GET /api/transitos`) y leer cualquier tránsito por id. | `Tarifas/TarifasController.cs:27,42`, `Infracciones/InfraccionesController.cs:33`, `Transitos/TransitosController.cs:67,90` | RN-13, RN-29, RN-32, RN-35 |
| S7 | **Saldo gratis.** `POST /api/cuenta/recargar` suma al saldo el monto que mande el cliente sin cobrar nada. Además, cada cuenta nueva recibe $50.000 de regalo. | `Cuenta/CuentaController.cs:33`, `FreeFlow.Infrastructure/Services/CuentaService.cs:9,37` | RN-17 |
| S8 | **Hub en tiempo real abierto.** Cualquier conexión puede llamar `JoinOperadores` y recibir en vivo placas e ids de usuario de todos los tránsitos. | `FreeFlow.Api/Hubs/TransitosHub.cs:9` | RN-35 |
| S9 | **CORS acepta cualquier origen con credenciales** y la validación de metadatos JWT no exige HTTPS. | `FreeFlow.Api/Program.cs:77,97` | — |
| S10 | **TLS de MQTT sin validar el certificado del broker** (`_ => true`): permite suplantar a AWS IoT Core. | `FreeFlow.Api/Services/MqttConsumerService.cs:85` | — |
| S11 | **Contraseña de la cámara en texto plano** dentro del script desplegado en la Jetson; aparece en el journal del servicio en cada reintento. Rotarla y moverla a variable de entorno. | Jetson: `~/felipe/yolo-alpr/jetson_camara_live.py` (fuera del repo) | — |

## 2. Lógica de negocio

| # | Hallazgo | Dónde | Regla |
|---|---|---|---|
| N1 | **Placa no registrada = infracción inmediata.** El flujo salta la ventana de pago posterior de 72 h. | `FreeFlow.Infrastructure/Services/TransitosService.cs:99-101` | RN-01, RN-27 |
| N2 | **El bloqueo cruzado cámara/RFID es por pórtico, no por vehículo.** Después de cualquier lectura de cámara se ignoran **todas** las lecturas RFID de ese pórtico durante 30 s: los vehículos que pasen detrás con TAG no se cobran. | `FreeFlow.Api/Services/MqttConsumerService.cs:164,191,233` | RN-02, RN-06 |
| N3 | **Deduplicación solo en memoria.** Con dos instancias del backend (Render escala) el mismo vehículo se cobra dos veces. Además devuelve al cliente el estado interno `en_proceso`. | `TransitosService.cs:24,50-65`, `MqttConsumerService.cs` | RN-04 |
| N4 | **El canal MQTT inventa el `transitoId` y la hora.** Rompe la idempotencia del edge y pone la hora de recepción en vez de la de captura. | `MqttConsumerService.cs:216,218` | RN-03, RN-05 |
| N5 | **Conversión a dólares con TRM fija.** Se cobra en USD con 3.800 COP/USD y un mínimo de 0,50 USD, mientras el tránsito guarda el valor en COP. Lo cobrado no cuadra con lo registrado. | `FreeFlow.Infrastructure/Services/StripePagosService.cs:95-99` | RN-14 |
| N6 | **Cobro sin clave de idempotencia.** Un reintento (red, timeout) puede crear dos cargos. | `StripePagosService.cs:107-120` | RN-15 |
| N7 | **Pago manual de pendientes sin control de concurrencia.** Dos clics simultáneos leen `pendiente` y cobran dos veces. | `TransitosService.cs:254-273` | RN-19 |
| N8 | **Hasta tres correos por cobro.** `TransitosService` envía recibo, `StripePagosService` envía otro y Stripe manda el suyo (`ReceiptEmail`). | `TransitosService.cs:125`, `StripePagosService.cs:116,124-143` | RN-20 |
| N9 | **Tres catálogos de categorías distintos.** Backend por defecto: I–VII con $5.700–$22.800. Frontend de vehículos: I–VII. Reglas y página de tarifas: MOTO + I–V + IE con $20.900–$67.600. Una categoría desconocida (por ejemplo "Carro" que manda el edge, o "MOTO" si no está en BD) se cobra a $5.700. | `TarifasService.cs:13-22,71-77`, `2 .frontend/src/lib/vehiculos.ts` (`CATEGORIAS`), `rules/CLASIFICACION_OFICIAL_COLOMBIA.md` | RN-07, RN-11 |
| N10 | **La tarifa se busca con la fecha actual y sin pórtico.** Un tránsito del buffer offline se cobra con la tarifa de hoy; las tarifas por pórtico existen en la tabla pero no se usan. | `TarifasService.cs:25-35,71-77` | RN-11 |
| N11 | **El cliente elige su categoría.** Puede registrar un carro como `MOTO` y no pagar nunca. | `VehiculosService.cs` (`Categoria = dto.Categoria`) | RN-10 |
| N12 | **Las motos no se pueden registrar**: la validación solo acepta `ABC123`. | `VehiculosService.cs:12` | RN-22 |
| N13 | **La misma placa puede estar en dos cuentas.** La unicidad se valida solo dentro de la cuenta; el cobro cae en la primera que devuelva la consulta. | `VehiculosService.cs:35-41`, `TransitosService.cs:89-91` | RN-23 |
| N14 | **Saldo prepago desconectado del cobro.** Existe saldo y `DebitarAsync`, pero el cobro de peajes solo usa la tarjeta. El saldo no tiene ningún efecto. | `CuentaService.cs`, `TransitosService.cs` | RN-16, RN-17 |
| N15 | **Pendientes eternos.** No hay vencimiento de 72 h, ni débito automático al vencer, ni escalamiento a infracción. | — | RN-18 |
| N16 | **Infracciones con estado de texto libre** y sin multa, descuento ni evidencia completa. | `InfraccionesService.cs` (`UpdateEstadoAsync`) | RN-28 |
| N17 | **El filtro de tránsitos se aplica después de paginar**: con filtros activos las páginas salen incompletas o vacías. | `TransitosService.cs:223-235` | — |
| N18 | **Tags RFID de menos de 8 caracteres hacen caer el proceso** (`rfidTag[^8..]`). | `TransitosService.cs:175,192` | — |
| N19 | **Exentos marcados como `cobrado`.** Distorsiona reportes de recaudo. | `TransitosService.cs:109-113` | RN-12 |

## 3. Estructura y mantenibilidad

### Backend
- **Dos `RegistroController` con la misma ruta** (`POST api/registro/completar`): uno en `Controllers/` (anónimo, "simulado", con `"test-user-id"` por defecto) y otro en `Controllers/Auth/`. ASP.NET no sabe cuál usar y responde 500 (`AmbiguousMatchException`).
- **La lógica de negocio vive en Infrastructure.** `FreeFlow.Core` solo tiene DTOs e interfaces. No hay entidades de dominio, ni máquina de estados del tránsito, ni objetos de valor (placa, categoría, dinero). Todo está en servicios que además hablan con Supabase y Stripe.
- **Supabase SDK como ORM** (Postgrest), mientras `stack.md` dice Entity Framework Core. Las consultas filtran en memoria y no hay transacciones.
- **Seis caminos de ingesta para el mismo evento**: `POST /api/transitos`, `POST /api/transitos/rfid`, MQTT `freeflow/camara`, MQTT `freeflow/rfid`, `RfidListenerService` (TCP a una IP de LAN, inalcanzable desde la nube) y `POST /api/detecciones` (tabla aparte). Cada uno deduplica distinto.
- `Console.WriteLine` en vez de `ILogger` en los servicios de dominio.
- Sin pruebas automáticas ni CI.

### Frontend
- **SignalR no se usa.** El monitoreo en vivo hace polling cada 3 s directo a la tabla `transitos` de Supabase desde el navegador (`components/DetectionLog.tsx`, `pages/operador/monitoreo-vivo.tsx`), saltándose el backend.
- **PQR va directo a Supabase** (`lib/pqr.ts`) sin pasar por el backend; su seguridad depende de RLS que no está versionado.
- Cada módulo de `lib/` arma su propio `axios` con `authHeaders()`; no hay instancia compartida con interceptores, ni manejo central de 401.
- `API_URL` por defecto `http://localhost:5087/api`; `stack.md` dice puerto 5000.
- La navegación documentada (`/cliente/pagos-pendientes`, `/operador/tarifas`, …) no existe: cada rol es una sola página apilada.
- Las vistas de operador y sysadmin (`layouts/operador-layout.tsx`, `pages/operador/*.tsx`, `pages/sysadmin/usuarios-staff.tsx`) usan animaciones de `framer-motion`; `design.md` §5.3 las prohíbe en esas zonas.
- Dependencias duplicadas o sin uso aparente: `framer-motion` y `motion`, cinco familias tipográficas (el diseño define dos), `@splinetool/*`.
- Las mismas skills copiadas tres veces: `.agents/`, `.trae/`, `.windsurf/` (~240 archivos).

### Edge (Jetson)
- **El script que corre en producción no está en el repo** (`jetson_camara_live.py`, con URL de backend fija por Tailscale).
- Siete scripts que se solapan (`jetson_detector.py`, `jetson_unified.py`, `jetson_streaming_script.py`, `rfid_client.py`, `pruebaConexion.py`, …) y cada uno envía un contrato distinto (MQTT, HTTP, `/detecciones`).
- Sin `requirements.txt`, sin buffer offline, sin type hints en la mayoría de funciones.

### Repositorio
- Binarios versionados: `mediamtx.zip` (16 MB), `mediamtx/mediamtx.exe`, `mediamtx/cloudflared.exe`, un `.mp4` en `.agents/`.
- `.agents/skills/` en la raíz tiene 131 skills de diseño, video y marketing que no tienen relación con el proyecto.
- Carpetas con espacios y numeración (`1. backend`, `2 .frontend` con un espacio antes del punto): obligan a comillas en toda herramienta y rompen scripts.
- Sin `.gitattributes` (lo exige `stack.md`).

---

## 4. Estructura objetivo propuesta

```
plataforma_peaje_free_flow/
├── backend/
│   ├── src/
│   │   ├── FreeFlow.Domain/          # Entidades, estados, objetos de valor, reglas puras (sin dependencias)
│   │   │   ├── Transitos/            # Transito, EstadoTransito, PoliticaDeduplicacion
│   │   │   ├── Tarifas/              # Categoria, Tarifa, ResolvedorTarifa
│   │   │   ├── Pagos/                # Dinero (COP), IntentoCobro
│   │   │   ├── Vehiculos/            # Placa (valida formatos), Vehiculo
│   │   │   └── Infracciones/         # Infraccion, EstadoInfraccion
│   │   ├── FreeFlow.Application/     # Casos de uso: ProcesarTransito, PagarPendiente, VencerPendientes…
│   │   ├── FreeFlow.Infrastructure/  # Supabase/Postgres, Stripe, correo, MQTT
│   │   └── FreeFlow.Api/             # Controladores delgados, políticas de autorización, hub
│   └── tests/
│       ├── FreeFlow.Domain.Tests/    # Una prueba por regla RN-xx
│       └── FreeFlow.Api.Tests/
├── frontend/
├── edge/                             # Un solo agente: captura → evento → buffer → envío
├── infra/                            # mediamtx.yml, mosquitto.conf, docker-compose (sin binarios)
└── docs/
```

Principios:
1. **Un solo caso de uso de ingesta** (`ProcesarTransito`) detrás de todos los canales. HTTP y MQTT solo traducen el mensaje.
2. **Las reglas viven en Domain** y se prueban sin Supabase ni Stripe.
3. **Autorización por políticas** (`[Authorize(Policy = "Staff")]`, etc.) en todos los controladores, con el rol leído de la BD y no del cliente.
4. **Deduplicación e idempotencia en la BD** (restricción única sobre `transito_id`, consulta por vehículo + pórtico + ventana), no en memoria.

## 5. Plan por fases

| Fase | Contenido | Resultado |
|---|---|---|
| **0. Contención** (1–2 días) | S1–S8: revocar/rotar claves, quitar `AllowAnonymous` de la ingesta (API key del pórtico), forzar `cliente` en el registro, `[Authorize]` + políticas por rol en staff/tarifas/infracciones/tránsitos, cerrar `recargar`, autenticar el hub. Borrar el `RegistroController` duplicado. | Nadie externo puede cobrar ni escalar privilegios. |
| **1. Catálogo y dinero** | Un único catálogo de categorías (RN-07) en BD + enum compartido; COP en todo el flujo (RN-14); idempotencia en la pasarela (RN-15); un solo correo (RN-20). | Cobros correctos y conciliables. |
| **2. Dominio y pruebas** | Crear `Domain` y `Application`, mover reglas, máquina de estados del tránsito, pruebas por regla. | Las reglas se pueden verificar en CI. |
| **3. Flujo completo** | Pendiente 72 h → débito → infracción (job programado), fusión LPR+TAG por vehículo, unicidad global de placa, formato de placas de moto. | El flujo de cobro cumple RN-01 a RN-28. |
| **4. Frontend y edge** | Frontend sobre SignalR y una instancia axios; rutas por sección; edge con un solo agente, buffer offline y el script de producción en el repo. | Capas alineadas con la arquitectura documentada. |
| **5. Higiene del repo** | Renombrar carpetas, sacar binarios, limpiar skills ajenas, `.gitattributes`, CI. | Repo navegable y reproducible. |
