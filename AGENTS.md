# Plataforma de Peaje Free-Flow — Guía para agentes

Sistema de peaje sin barreras para Colombia. Una Jetson en el pórtico lee placas (LPR/OCR) y TAGs RFID; el backend decide si cobra, deja el tránsito pendiente o genera una infracción; el frontend sirve a clientes, operadores y administradores.

Proyecto universitario en estado de prototipo: hay deuda importante de seguridad y de lógica de negocio. Lee [`4. documentacion/diagnostico_2026-10.md`](<4. documentacion/diagnostico_2026-10.md>) antes de cambiar algo del flujo de cobro.

## Fuente de verdad

| Tema | Documento |
|---|---|
| **Reglas de negocio (manda sobre el código)** | [`4. documentacion/reglas_de_negocio.md`](<4. documentacion/reglas_de_negocio.md>) |
| Estado actual y deuda conocida | [`4. documentacion/diagnostico_2026-10.md`](<4. documentacion/diagnostico_2026-10.md>) |
| Requerimientos funcionales (RF/RNF) | `4. documentacion/requerimientos_peaje_free_flow_v2.md` |
| Procesos operativos | `4. documentacion/concepto_operacional.md` |
| Responsabilidades por capa | `4. documentacion/arquitectura_capas.md` |
| Clasificación vehicular ANI | `rules/CLASIFICACION_OFICIAL_COLOMBIA.md` |
| Sistema de diseño UI | `4. documentacion/design.md` |

Si una regla de `reglas_de_negocio.md` y el código no coinciden, el código está mal. Si la regla debe cambiar, se cambia primero el documento.

## Mapa del repositorio

| Carpeta | Qué es | Guía propia |
|---|---|---|
| `1. backend/` | API ASP.NET Core (.NET 10): `FreeFlow.Api` → `FreeFlow.Infrastructure` → `FreeFlow.Domain` (reglas) + `FreeFlow.Core` (contratos); pruebas en `tests/`; migraciones en `sql/` | [`1. backend/AGENTS.md`](<1. backend/AGENTS.md>) |
| `2 .frontend/` | React 19 + TypeScript + Vite + Tailwind 4 + shadcn | [`2 .frontend/AGENTS.md`](<2 .frontend/AGENTS.md>) |
| `3. deteccion/` | Scripts Python para la Jetson (YOLO + OCR, RFID, métricas, streaming) | [`3. deteccion/AGENTS.md`](<3. deteccion/AGENTS.md>) |
| `4. documentacion/` | Requerimientos, arquitectura, operación, reglas de negocio | — |
| `rules/` | Clasificación vehicular y regla de dependencias | — |
| `mediamtx/`, `mediamtx.yml`, `mosquitto.conf` | Servidor de video y broker MQTT local | — |

Los nombres de carpeta tienen espacios (y `2 .frontend` tiene un espacio antes del punto). **Cita siempre las rutas entre comillas** en la terminal.

## Flujo principal

```
Jetson (placa / EPC) ──MQTT freeflow/camara|rfid──┐
                    └─HTTP POST /api/transitos ───┤
                                                  ▼
                             TransitosService.ProcesarAsync
                     dedup → vehículo → tarifa → Stripe → estado
                                                  │
                     Supabase (Postgres) ◄────────┤
                     SignalR /hubs/transitos ◄────┘ (grupo "operadores")
Frontend ── REST /api/* + JWT de Supabase Auth ──► Backend
Jetson ── RTSP ──► MediaMTX ── HLS/WebRTC ──► Frontend
```

Servicios externos en uso: Supabase (Postgres + Auth), Stripe (tarjeta off-session), AWS IoT Core (MQTT), Resend (correo), Render (backend), Vercel (frontend), Tailscale (acceso a la Jetson).

## Cómo correr

```bash
# Backend → http://localhost:5087
cd "1. backend" && dotnet run --project FreeFlow.Api

# Frontend → http://localhost:5173
cd "2 .frontend" && pnpm install && pnpm dev

# Verificación (lo mismo que corre el CI en .github/workflows/ci.yml)
cd "1. backend" && dotnet build FreeFlow.slnx && dotnet test FreeFlow.slnx
cd "2 .frontend" && pnpm build
```

Configuración: el backend lee `FreeFlow.Api/appsettings.json`, ignorado por git, con las secciones `Supabase`, `Stripe`, `Mqtt`, `MediaMTX`, `Jetson`, `RfidAntena`, `Resend` y `Email`. El frontend lee `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_STREAM_BASE_URL`; la clave publicable de Stripe (modo test) está escrita directamente en `src/pages/cliente/metodos-pago.tsx` y debería pasar a variable de entorno. El edge usa `3. deteccion/.env` (ver `.env.example`).

Pruebas automáticas: solo las reglas de dominio (`1. backend/tests`). El resto se verifica compilando y ejecutando el flujo afectado. Antes de desplegar el backend, aplica las migraciones pendientes de `1. backend/sql/` en Supabase.

**Modo simulación** (`Simulacion:Habilitada`, por defecto `true`): permite recargar saldo sin pagar y mandar tránsitos sin la clave del pórtico, para pruebas. En producción va en `false`.

## Reglas que no se negocian

1. **Nunca versionar secretos**: `appsettings*.json`, `.env`, certificados `.pem`, tokens en configs de herramientas (`.codex/`, `.mcp.json`). Revisar `git diff` antes de cada commit.
2. **Toda decisión de cobro vive en el backend.** El edge solo reporta lecturas; el frontend solo muestra y pide acciones.
3. **Todo endpoint nuevo declara su autorización** (`[Authorize(Policy=...)]` o `[AllowAnonymous]` justificado). La autorización por rol se valida en el backend, nunca solo en el frontend.
4. **El rol nunca viene del cliente.** El autorregistro crea `cliente`; solo un `superadmin` asigna otros roles.
5. **Dinero en COP enteros** (`decimal` sin centavos), sin conversiones de moneda en el flujo de cobro.
6. **Un cambio en el flujo de cobro, tarifas, categorías, infracciones o pagos** debe citar las reglas `RN-xx` que toca y mantener sus invariantes (deduplicación por vehículo, idempotencia por `transitoId`, ventana de 72 h).
7. **Un solo catálogo de categorías** (`MOTO`, `I`–`V`, `IE_*`). No agregar listas locales de categorías en ningún archivo.
8. Código compatible con Windows y Linux (rutas con `Path.Combine` / `pathlib`).

## Convenciones

- Idioma del dominio y de la UI: **español** (`Transito`, `Tarifa`, `Infraccion`, `porticoId`). Código de infraestructura puede usar inglés.
- Commits: Conventional Commits en español, en imperativo (`fix(transitos): deduplicar por vehículo y no por pórtico (RN-02)`). Sin firmas de herramientas de IA (`Co-Authored-By`, "Generated with…").
- Ramas: `feat/…`, `fix/…`, `chore/…` desde `main`, vía PR.
- Dependencias del frontend con versión exacta (sin `^`), solo `pnpm`. Ver `rules/package_management.md`.

## Hardware de laboratorio

- Jetson: `labiot@172.16.118.114` (eMMC interna + SSD NVMe en `/mnt/ssd`). El código desplegado está en `~/felipe/yolo-alpr` (enlace a la SSD) y corre como `freeflow_detector.service`.
- El script en producción (`jetson_camara_live.py`) **no está en el repo**: cualquier cambio del edge debe traerse primero a `3. deteccion/`.
