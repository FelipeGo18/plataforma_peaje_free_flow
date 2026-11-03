# Plataforma de Peaje Free-Flow

Peaje sin barreras para Colombia. En el pórtico, una Jetson lee las placas (LPR/OCR) y los TAG RFID. Con esa lectura, el backend decide si cobra, deja el tránsito pendiente o genera una infracción. El frontend lo usan los clientes, los operadores y la administración.

Es un proyecto universitario en estado de prototipo.

## Cómo funciona

```
Jetson (placa / TAG) ── MQTT o HTTP ──► Backend (.NET) ──► Supabase (Postgres)
                                           │  Stripe (cobro con tarjeta)
                                           └─ SignalR ──► Frontend (operadores, en vivo)
Frontend ── REST /api + JWT de Supabase Auth ──► Backend
Jetson ── RTSP ──► MediaMTX ── HLS/WebRTC ──► Frontend
```

## Estructura

| Carpeta | Qué hay |
|---|---|
| [`1. backend/`](<1. backend/>) | API ASP.NET Core (.NET 10): `FreeFlow.Api`, `FreeFlow.Infrastructure`, `FreeFlow.Domain` (reglas) y `FreeFlow.Core` (contratos). Pruebas en `tests/` y migraciones en `sql/` |
| [`2 .frontend/`](<2 .frontend/>) | React 19, TypeScript, Vite, Tailwind 4 y shadcn |
| [`3. deteccion/`](<3. deteccion/>) | Scripts de Python para la Jetson: YOLO, OCR, RFID, métricas y streaming |
| [`4. documentacion/`](<4. documentacion/>) | Requerimientos, arquitectura, operación y reglas de negocio |
| [`rules/`](rules/) | Clasificación vehicular oficial y reglas del proyecto |
| `mediamtx/`, `mediamtx.yml`, `mosquitto.conf` | Servidor de video y broker MQTT para correr en local |

Los nombres de las carpetas tienen espacios, y `2 .frontend` lleva uno antes del punto. En la terminal, escribe siempre las rutas entre comillas.

## Cómo correrlo

Requisitos: .NET 10, Node 24 y pnpm 10.

```bash
# Backend: http://localhost:5087
cd "1. backend" && dotnet run --project FreeFlow.Api

# Frontend: http://localhost:5173
cd "2 .frontend" && pnpm install && pnpm dev
```

**Configuración**
- **Backend:** lee `FreeFlow.Api/appsettings.json`, que no está en git. Lleva las secciones `Supabase`, `Stripe`, `Mqtt`, `MediaMTX`, `Jetson`, `RfidAntena`, `Resend` y `Email`.
- **Frontend:** usa `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_STREAM_BASE_URL` y `VITE_STRIPE_PUBLISHABLE_KEY`.
- **Jetson:** usa `3. deteccion/.env` (copia `.env.example`).

**Modo simulación** (`Simulacion:Habilitada`, encendido por defecto): permite recargar saldo sin pagar y mandar tránsitos sin la clave del pórtico. Sirve para pruebas; en producción va apagado.

## Verificación

Son las mismas comprobaciones que corre el CI (`.github/workflows/ci.yml`) en cada PR:

```bash
cd "1. backend" && dotnet build FreeFlow.slnx && dotnet test FreeFlow.slnx
cd "2 .frontend" && pnpm build
```

## Documentación

- **Reglas de negocio:** [`reglas_de_negocio.md`](<4. documentacion/reglas_de_negocio.md>). Mandan sobre el código.
- **Estado actual y deuda conocida:** [`diagnostico_2026-10.md`](<4. documentacion/diagnostico_2026-10.md>).
- **Requerimientos:** [`requerimientos_peaje_free_flow_v2.md`](<4. documentacion/requerimientos_peaje_free_flow_v2.md>).
- **Arquitectura por capas:** [`arquitectura_capas.md`](<4. documentacion/arquitectura_capas.md>).
- **Sistema de diseño:** [`design.md`](<4. documentacion/design.md>).
- **Guía para contribuir y para asistentes de código:** [`AGENTS.md`](AGENTS.md). Ahí están las reglas que no se negocian, las convenciones de commits y ramas, y el detalle de cada carpeta.
