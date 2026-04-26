# 🏗️ Stack Tecnológico y Reglas del Proyecto

**Proyecto:** Plataforma de Peaje de Flujo Libre Inteligente
**Versión:** 1.3
**Última actualización:** Abril 2026

---

## 1. Resumen de Arquitectura

El sistema se divide en **tres capas independientes** organizadas bajo una arquitectura distribuida (Edge-to-Cloud):

```text
┌─────────────┐     HTTP/REST      ┌──────────────────┐     HTTP POST     ┌─────────────┐
│  Frontend   │ ◄───────────────►  │   Backend .NET   │ ◄───────────────  │ LPR Engine  │
│ (React+TS)  │  SignalR (Datos)   │  (ASP.NET Core)  │    /api/tolls     │ (Python Edge)│
└─────────────┘                    └──────────────────┘                   └─────────────┘
      │                                                                          │
      │        WebRTC (Video)      ┌──────────────────┐     Push RTSP/RTMP       │
      └─────────────────────────── │     MediaMTX     │ ◄────────────────────────┘
                                   │ (Video Streaming)│
                                   └──────────────────┘
```

---

## 2. Stack Tecnológico

### 2.1 Backend y Nube — ASP.NET Core (.NET 8+)

| Aspecto                      | Tecnología                  |
| ---------------------------- | ---------------------------- |
| **Runtime**            | .NET 8 / .NET 10 (LTS)       |
| **Framework**          | ASP.NET Core Web API         |
| **Arquitectura**       | Clean Architecture (3 capas) |
| **ORM**                | Entity Framework Core        |
| **Base de datos**      | PostgreSQL (Supabase / RDS)  |
| **Tiempo Real (Datos)**| SignalR (WebSockets)         |
| **Servidor de Video**  | MediaMTX (WebRTC/RTSP)       |
| **Autenticación**     | JWT Bearer + 2FA             |

### 2.2 Frontend — React + TypeScript + Tailwind CSS v4

| Aspecto                   | Tecnología                                    |
| ------------------------- | ---------------------------------------------- |
| **Bundler**         | Vite 8                                       |
| **UI Library**      | React 19                                       |
| **Lenguaje**        | TypeScript 6 (strict)                          |
| **CSS**             | Tailwind CSS 4 (plugin `@tailwindcss/vite`) |
| **Componentes UI**  | ShadCN/UI (Base UI)                            |
| **Iconos**          | Lucide React                                   |
| **Package Manager** | pnpm 10                                        |
| **Routing**         | React Router 7                                 |
| **Estado servidor** | TanStack React Query 5                         |
| **HTTP**            | Axios                                          |
| **Animaciones**     | GSAP 3 + ScrollTrigger                         |
| **Smooth Scroll**   | Lenis                                          |
| **Fuente UI**       | Space Grotesk Variable                         |
| **Fuente Datos**    | JetBrains Mono                                 |
| **Video Player**    | WebRTC nativo (HTML5)                          |

### 2.3 LPR Engine (Edge) — Python

| Aspecto                   | Tecnología                                    |
| ------------------------- | ---------------------------------------------- |
| **Lenguaje**        | Python 3.10+                                   |
| **Visión**          | OpenCV, YOLO (Ultralytics), Motor OCR          |
| **Streaming Activo**| FFmpeg (Push de video hacia la nube)           |
| **Rol**             | Demonio/Worker local en NVIDIA Jetson          |
| **Tolerancia**      | Caché local (SQLite/JSON) offline fallback     |

---

## 3. Reglas del Proyecto

### 3.1 Compatibilidad Cross-Platform (Windows + Linux)

> **CRÍTICO:** Todo el proyecto debe compilar, ejecutarse y desarrollarse tanto en **Windows** como en **Linux** sin modificaciones.

| Regla                          | Detalle                                                                                                                                                                  |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Rutas de archivos**    | Usar siempre `/` o `Path.Combine()` en .NET. Nunca usar `\` hardcoded. En Python usar `pathlib.Path`.                                                            |
| **Fin de línea**        | Configurar `.gitattributes` con `* text=auto eol=lf`.                                                                                                                |
| **Scripts de proyecto**  | Los scripts en `package.json` deben funcionar en ambos SO. Usar herramientas cross-platform (`shx`, `cross-env`) si se necesitan comandos de shell.                |
| **Variables de entorno** | Usar archivos `.env` + librerías (`dotenv` en Python, `IConfiguration` en .NET). Nunca asignar variables de entorno con sintaxis específica de un SO en scripts. |

### 3.2 Lenguaje y Tipado

| Regla                | Detalle                                                                                 |
| -------------------- | --------------------------------------------------------------------------------------- |
| **Frontend**   | Solo **TypeScript**. Cero archivos `.js`. `strict: true` en `tsconfig.json`. |
| **Backend**    | C# con nullable reference types habilitados (`<Nullable>enable</Nullable>`).          |
| **LPR Engine** | Python con type hints obligatorios en funciones y métodos de clase.                   |

### 3.3 Package Manager

| Regla                | Detalle                                                                                  |
| -------------------- | ---------------------------------------------------------------------------------------- |
| **Frontend**   | Solo **pnpm**. Nunca `npm` ni `yarn`. El lockfile es `pnpm-lock.yaml`.        |
| **Backend**    | NuGet (gestionado por `dotnet restore`).                                               |
| **LPR Engine** | `pip` + `requirements.txt` (siempre dentro de un virtualenv).                        |

### 3.4 Estructura de Carpetas

| Regla                        | Detalle                                                                                                                                                         |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Raíz del proyecto** | `2 .frontend/`, `1. backend/`, `3. deteccion/` y `4. documentacion/` viven en la raíz del repositorio. No existe carpeta `src/` global. |
| **Independencia**      | Cada capa es independiente en ejecución y dependencias.                                                                                                         |
| **Documentación**     | Toda la documentación arquitectónica e historial va en `4. documentacion/`.                                                                                    |

### 3.5 Comunicación entre Servicios

| Ruta / Protocolo   | Origen → Destino          | Descripción                                                                                                          |
| ------------------ | -------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `POST /api/tolls`  | LPR Engine → Backend .NET | La Jetson envía la lectura final procesada (placa, foto, timestamp) para registro y cobro en la base de datos central. |
| `GET/PUT /api/*`   | Frontend → Backend .NET   | Peticiones REST de la interfaz web para administrar el sistema.                                                       |
| `wss://.../hub`    | Backend .NET ➔ Frontend   | Eventos en tiempo real mediante SignalR notificando nuevos cruces vehiculares al dashboard web.                       |
| `RTSP / RTMP`      | LPR Engine → MediaMTX     | FFmpeg empujando el flujo de video procesado continuo desde la Jetson hacia el servidor multimedia central.           |
| `WebRTC`           | MediaMTX → Frontend       | El navegador consume el video desde la nube con latencia ultra baja.                                                  |

### 3.6 Puertos por Defecto (Desarrollo Local)

| Servicio                   | Puerto   |
| -------------------------- | -------- |
| Frontend (Vite dev server) | `5173` |
| Backend .NET               | `5000` |
| PostgreSQL                 | `5432` |
| MediaMTX (WebRTC)          | `8889` |
| MediaMTX (Ingesta RTSP)    | `8554` |

---

## 4. Comandos de Desarrollo Rápido

### Frontend
```bash
cd "2 .frontend"
pnpm install
pnpm dev          # → http://localhost:5173
```

### Backend .NET
```bash
cd "1. backend"
dotnet restore
dotnet run --project FreeFlow.Api   # → http://localhost:5000
```

### LPR Engine (Edge)
```bash
cd "3. deteccion"
python -m venv venv
# Activar venv (depende de SO)
pip install -r requirements.txt
python main.py    # → Inicia captura y transmisión
```

---

## 5. Versionado

| Versión | Fecha      | Autor            | Descripción                           |
| -------- | ---------- | ---------------- | -------------------------------------- |
| 1.0      | Abril 2026 | Felipe González | Definición inicial del stack y reglas |
| 1.1      | Abril 2026 | Felipe González | Migración de frontend a React + TS    |
| 1.2      | Abril 2026 | Felipe González | Corrección a arquitectura Edge-to-Cloud, MediaMTX y SignalR |
| 1.3      | Abril 2026 | Felipe González | Fusión de frontend UI moderno (ShadCN, React Router 7, GSAP, Space Grotesk) y actualización de nombres de directorios |
