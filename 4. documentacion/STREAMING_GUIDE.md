# 📡 Guía de Infraestructura de Streaming — FreeFlow

Documentación técnica del sistema de transmisión de video en tiempo real para la plataforma de peaje Free-Flow.

---

## 🗺️ Arquitectura General

```
┌─────────────────────────────────────────────────────────────────┐
│                        RED (Tailscale / LAN)                    │
│                                                                 │
│  ┌──────────────┐   RTSP (TCP)   ┌──────────────┐  HLS/WebRTC  ┌──────────────┐
│  │   Jetson     │ ─────────────► │  PC Servidor │ ───────────► │  Navegador   │
│  │  (Origen)    │  :8554         │  (MediaMTX)  │    :8888     │  (Admin)     │
│  └──────────────┘                └──────────────┘              └──────────────┘
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
```

| Componente | Rol | Puerto |
|---|---|---|
| **Jetson Nano** | Captura video + YOLO + OCR, envía RTSP | — |
| **MediaMTX (PC)** | Servidor de streaming, recibe RTSP y sirve HLS | 8554 (entrada), 8888 (salida), 8889 (API) |
| **Navegador admin** | Consume el stream HLS desde MediaMTX | — |

---

## 🖥️ 1. Servidor MediaMTX (PC Windows)

MediaMTX es el servidor de medios que recibe el stream de la Jetson y lo sirve al navegador.

### Archivos

```
plataforma_peaje_free_flow/
└── mediamtx/
    ├── mediamtx.exe              ← Ejecutable del servidor
    ├── mediamtx-freeflow.yml     ← Config personalizada del proyecto ✅
    └── mediamtx.yml              ← Config por defecto (no usar)
```

### Configuración activa (`mediamtx-freeflow.yml`)

```yaml
logLevel: info
logDestinations: [stdout]

api: yes
apiAddress: 0.0.0.0:8889     # Panel de control (opcional)

rtsp: yes
rtspAddress: 0.0.0.0:8554    # Recibe el stream de la Jetson

webrtc: yes
webrtcAddress: 0.0.0.0:8888  # Sirve el video al navegador
webrtcLocalUDPAddress: :8189
webrtcAllowOrigin: '*'

paths:
  camara1:
    source: publisher          # Espera que alguien publique en /camara1
```

### ▶️ Cómo correr el servidor

Abre una terminal en la carpeta `mediamtx/` y ejecuta:

```powershell
cd plataforma_peaje_free_flow\mediamtx
.\mediamtx.exe mediamtx-freeflow.yml
```

El servidor está listo cuando ves en la consola:
```
INF MediaMTX v1.x.x
INF [RTSP] listener opened on :8554
INF [WebRTC] listener opened on :8888
```

> ⚠️ **Importante:** el servidor debe estar corriendo ANTES de lanzar el script de la Jetson.

---

## 🤖 2. Jetson Nano — Script de Streaming

El script Python en la Jetson hace 3 cosas en paralelo:
1. **Lee** el video frame a frame
2. **Procesa** cada frame con YOLO (detección de placas) + OCR (lectura)
3. **Transmite** el video anotado por RTSP hacia MediaMTX

### Archivo

```
plataforma_peaje_free_flow/
└── jetson_streaming_script.py
```

### Variables a configurar antes de correr

Abre el script y edita las líneas del inicio:

```python
# Línea 9 — Ruta del video fuente (o cámara real)
VIDEO_PATH = "/home/labiot/felipe/yolo-alpr/videos_pruebas/placas_muestra_3.mkv"

# Línea 10 — Ruta al modelo YOLO entrenado
MODEL_PATH = "/home/labiot/felipe/yolo-alpr/entrenamiento1280x1280/runs/detect/train6/weights/best.pt"

# Línea 11 — IP local del PC donde corre MediaMTX (no Tailscale, la IP de LAN)
MEDIA_MTX_IP = "172.16.112.156"
```

> 🔑 La `MEDIA_MTX_IP` debe ser la **IP local** del PC servidor dentro de la misma red (no la IP de Tailscale). La Jetson y el servidor deben estar en la misma red física.

### ▶️ Cómo correr en la Jetson

Conectarse por SSH a la Jetson:

```bash
ssh labiot@<ip-de-la-jetson>
```

Activar el entorno de Python (si aplica) y correr el script:

```bash
cd /home/labiot/felipe/yolo-alpr
conda activate yolo   # o source venv/bin/activate, según corresponda

python3 /ruta/a/jetson_streaming_script.py
```

El script está funcionando cuando ves en consola:
```
[INFO] Iniciando streaming RTSP a rtsp://172.16.x.x:8554/camara1
```

### Alternativa sin YOLO — stream de video puro con `ffmpeg`

Si solo quieres transmitir el video sin procesamiento YOLO/OCR, hay dos opciones:

**✅ Opción recomendada — copia directa (sin re-encodear, más rápido)**

```bash
# Desde la Jetson (con el venv activado o sin él, ffmpeg no lo necesita)
ffmpeg -re -stream_loop -1 \
  -i /home/labiot/felipe/yolo-alpr/placas_procesado_720p.mp4 \
  -c:v copy \
  -f rtsp -rtsp_transport tcp \
  rtsp://172.16.112.156:8554/camara1
```

> `-c:v copy` no re-encodea — envía el video tal cual está en el archivo. Usa mucho menos CPU y tiene menos latencia.  
> `-stream_loop -1` hace que el video se repita en bucle infinito.

**⚙️ Opción alternativa — re-encodear a H.264 baseline (si hay problemas de compatibilidad)**

```bash
ffmpeg -re -stream_loop -1 \
  -i /home/labiot/felipe/yolo-alpr/placas_procesado_720p.mp4 \
  -c:v libx264 -profile:v baseline -preset ultrafast \
  -f rtsp -rtsp_transport tcp \
  rtsp://172.16.112.156:8554/camara1
```

> Usar esta variante si el navegador no puede reproducir el stream con `-c:v copy` (problema de codec).

---

## 🌐 3. Acceso Remoto con Tailscale

Para que un admin vea el stream **desde cualquier red** (fuera de la universidad, desde casa, etc.) se usa **Tailscale**.

### ¿Por qué Tailscale?

- Le asigna una **IP fija permanente** (ej: `100.105.1.63`) al servidor, sin importar en qué red esté
- Cualquier PC con Tailscale en la misma organización puede acceder
- No requiere abrir puertos ni configurar routers

### Setup del servidor (una sola vez)

1. Instalar Tailscale en el **PC servidor**: [tailscale.com/download](https://tailscale.com/download)
2. Iniciar sesión con la cuenta de la organización
3. Obtener la IP fija de Tailscale:
   ```powershell
   tailscale ip -4
   # Resultado: 100.105.1.63  ← esta IP nunca cambia
   ```
4. Esa IP ya está configurada en el frontend: `VITE_STREAM_BASE_URL=http://100.105.1.63:8888`

### Setup de un admin nuevo (una sola vez)

1. Instalar Tailscale en su PC
2. Iniciar sesión con la misma cuenta/organización
3. Clonar el repo y crear su `.env` copiando `.env.example`:
   ```powershell
   copy "2 .frontend\.env.example" "2 .frontend\.env"
   ```
4. Editar el `.env` y pegar la `VITE_STREAM_BASE_URL` con la IP de Tailscale del servidor
5. `npm install` y `npm run dev` — **ya puede ver el stream**

---

## 🔄 4. Orden de arranque del sistema

Siempre arrancar en este orden:

```
1️⃣  PC Servidor  → ejecutar mediamtx.exe
2️⃣  Jetson       → ejecutar jetson_streaming_script.py (o ffmpeg)
3️⃣  Navegador    → abrir el frontend y navegar a "Monitoreo en Vivo"
```

---

## 🐛 5. Troubleshooting

### El stream no aparece en el navegador

| Síntoma | Causa probable | Solución |
|---|---|---|
| `Connection Refused` en consola del navegador | MediaMTX no está corriendo | Iniciar `mediamtx.exe` primero |
| MediaMTX corre pero no hay imagen | La Jetson no está transmitiendo | Verificar que el script Python esté activo |
| Funciona en LAN pero no en otra red | Tailscale no está conectado | `tailscale up` en el admin y en el servidor |
| IP del servidor cambió | Están en otra red sin Tailscale | Actualizar `MEDIA_MTX_IP` en la Jetson y `VITE_STREAM_BASE_URL` en `.env` |

### Verificar que MediaMTX recibe el stream

Abre en el navegador: `http://localhost:8889/v3/paths/list`

Si la Jetson está transmitiendo, verás `"camara1"` con `"ready": true`.

### Ver la cámara directamente (sin frontend)

Abre en el navegador:
```
http://<IP-servidor>:8888/camara1
```
MediaMTX tiene un reproductor web integrado.

---

## 📦 Dependencias

### PC Servidor (Windows)
- `mediamtx.exe` — ya incluido en `/mediamtx/`

### Jetson Nano (Linux ARM)
```bash
pip install ultralytics fast-plate-ocr opencv-python numpy
# FFmpeg debe estar instalado:
sudo apt install ffmpeg
```

---

*Documentación generada para el proyecto FreeFlow — Plataforma de Peaje Electrónico.*
