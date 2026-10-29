# Detección (Edge) — Jetson

Lee primero el [`AGENTS.md`](../AGENTS.md) raíz. Responsabilidades de esta capa: [`arquitectura_capas.md`](<../4. documentacion/arquitectura_capas.md>) "Capa 1".

## Qué hace y qué no

Hace: capturar video, detectar vehículo y placa (YOLO + OCR), leer TAGs RFID (antena UHF Yanzeo por TCP), estimar el tipo de vehículo, empaquetar el evento de tránsito, publicarlo al backend, transmitir video a MediaMTX y exponer métricas de salud.

**No** decide cobros, no consulta usuarios, no decide infracciones y no habla con el frontend.

## Scripts

| Archivo | Rol | Envía a |
|---|---|---|
| `jetson_camara_live.py` + `portico/` | **Detector del pórtico**: placa por foto en alta resolución al pasar por la zona de captura (ver abajo) | HTTP `POST /api/transitos` |
| `evaluar_modelo.py` | Acierto por clase de un modelo YOLO en un split del dataset, en porcentaje (para comparar modelos) | consola |
| `evaluar_ocr.py` | Acierto del OCR: recorta placas del dataset, se etiquetan a mano (`preparar` → `etiquetar` → `calcular`). El dataset es sobre todo de placas extranjeras; las que no son colombianas se marcan con `x` | consola, `evaluacion_ocr/` |
| `jetson_detector.py` | Detector YOLO + OCR | MQTT `freeflow/camara` (AWS IoT Core) |
| `jetson_unified.py` | Detector con mapeo a categoría tarifaria | HTTP `POST /api/transitos` |
| `jetson_streaming_script.py` | Detector + envío a tabla de detecciones | HTTP `POST /api/detecciones` |
| `portico/rfid.py` | **Lector de la antena RFID** (Yanzeo TCP): hilo del detector si `RFID_IP` está definido, o solo con `python -m portico.rfid [--ip X] [--crudo]` | HTTP `POST /api/transitos/rfid` |
| `antena_rfid_aws.py` | Lector de la antena RFID anterior (usar `portico/rfid.py`) | MQTT `freeflow/rfid` |
| `rfid_client.py`, `pruebaConexion.py`, `leer_tag.py` | Pruebas de la antena | HTTP `POST /api/transitos/rfid` / consola |
| `jetson_metrics_agent.py` | Servidor HTTP de métricas (tegrastats, disco, procesos) | Lo consulta el backend (`Jetson:MetricsUrl`) |
| `diagnostico_mqtt.py`, `setup_certs_paste.py`, `setup_jetson_aws.sh` | Diagnóstico y configuración de certificados AWS IoT | — |

En producción corre `~/felipe/yolo-alpr/jetson_camara_live.py`, lanzado por `freeflow_detector.service` con el venv `~/felipe/yolo-alpr/venv`. La versión del repo es la fuente; la de la Jetson sigue siendo la vieja (un solo YOLO sobre el substream) hasta que se despliegue.

### Pipeline del pórtico (`portico/`)

```
captura.py    stream PRINCIPAL (2880×1616, 20 fps) → últimos BUFFER_SEG s en memoria
vehiculos.py  YOLO vehículos solo dentro de ZONA + ByteTrack → disparo al salir de la zona (o a ZONA_MAX_SEG)
placas.py     fotos del buffer mientras estuvo en la zona → recorte del vehículo → YOLO placa → mejores recortes
              (tamaño × nitidez) → fast-plate-ocr → voto por carácter → formato CO → CONF_MIN_LECTURA
publicador.py evento del contrato (hora = primer fotograma en la zona) → backend, o a SALIDA_DIR en simulación
```

- Un solo stream: el fotograma donde se sigue el vehículo es el mismo del que sale la foto, sin sincronizar substream y main.
- Un vehículo está en la zona cuando el centro del borde inferior de su caja (donde va la placa) cae dentro. Si se movió claramente al revés de `SENTIDO` no se publica; quieto sí (sirve para probar con una placa en el celular).
- Sin consenso o con confianza baja no se publica: va a `SALIDA_DIR/sin_lectura.jsonl` con su foto para revisión manual.
- Modelos provisionales: `yolo11n` (COCO) para vehículos y el `best.pt` de 7 clases para placa. Se cambian por los modelos separados con `MODEL_VEHICULOS_PATH` y `MODEL_PLACAS_PATH`.
- Probar con un video sin tocar el backend: `python jetson_camara_live.py --fuente video.mp4 --simulacion --max-seg 40`. Con archivo se procesan todos los fotogramas en orden (resultado repetible).
- `DISPARO=placa` sigue la placa en vez del vehículo (pruebas con una placa en el celular, sin carro). La categoría sale `null`.
- `--ver` abre dos ventanas (solo con pantalla, en el escritorio de la Jetson): el video con la zona y los vehículos (tecla `z`: redibujar la zona con el mouse; se aplica en caliente y se guarda en `.env`), y en cada paso la foto del buffer con los recortes de placa y lo que leyó el OCR. `GUARDAR_RECORTES=1` guarda lo mismo en `SALIDA_DIR/recortes/`.

### Panel web y video (`portico/panel.py`)

```
Cámara ──RTSP──► MediaMTX (sin recodificar) ──WebRTC/WHEP :8890──► <video> de la página "Cámara del pórtico"
                    └─RTSP 127.0.0.1:8554/camara1──► detector ──WebSocket :8765──► <canvas> encima del video
```

- MediaMTX es la única conexión a la cámara; el detector y la web leen de él. Configuración de referencia en `mediamtx.jetson.example.yml`.
- El panel (`PANEL_PUERTO`) manda JSON: `hola` (al conectar), `cuadro` (recuadros en fracciones 0–1, hasta 15/s), `zona`, `snap` (lectura con foto y recortes en base64) y `error`. El navegador cambia la zona con `{"tipo":"zona","zona":[x1,y1,x2,y2]}`; se aplica en caliente y se guarda en `.env`. El contrato está en el docstring de `panel.py`; el frontend lo tipa en `src/lib/portico-panel.ts`.
- `PANEL_TOKEN` protege el cambio de zona. Sin él, cualquiera en la red del laboratorio o Tailscale puede cambiarla: aceptable para pruebas, no para producción.

El objetivo es un solo agente (captura → evento → buffer offline → envío). No agregues scripts nuevos que repitan el pipeline; extiende el que corre en producción.

## Contrato de salida

El contrato completo (HTTP y MQTT) está en la skill `contrato-transito`. Reglas mínimas:

1. `transitoId`: UUID v4 generado en el edge, uno por tránsito (RN-03).
2. `timestamp`: hora de captura en UTC, ISO 8601 con `Z` (RN-05).
3. `categoriaVehicular`: **código tarifario** (`MOTO`, `I`–`V`, `IE_*`), nunca el tipo visual ("Carro", "Bus"). El mapeo clase del modelo → categoría está en `jetson_camara_live.py` (`CATEGORIA_POR_CLASE`) y es una estimación (RN-09). Si no se sabe el tipo, se envía `null`.
4. Deduplicar localmente la misma placa dentro de la ventana antes de publicar (no reemplaza la deduplicación del backend).
5. Placa normalizada: mayúsculas, sin espacios ni guiones.

## Reglas al escribir código aquí

- Python 3.10, type hints en funciones nuevas, `pathlib.Path` para rutas.
- Configuración solo por variables de entorno (`.env` + `python-dotenv`). **Nada de URLs, IPs, usuarios o contraseñas escritos en el código.** Hoy hay URLs RTSP con credenciales y URLs de backend fijas: no las copies.
- Certificados de AWS IoT fuera del repo (ya están en `.gitignore`).
- Dependencias en `requirements.txt` con versiones fijas (tomadas del venv de la Jetson; `torch` va desde el wheel de NVIDIA).
- Si el backend no responde, el evento no se pierde (RN-38): `portico/envios.py` lo guarda en `SALIDA_DIR/envios/pendientes` y un solo hilo reenvía en orden, con espera creciente, también tras reiniciar. Un 4xx va a `envios/rechazados` para revisión. Reenviar es seguro por el `transitoId` (RN-03). Placa y TAG comparten la misma cola.

## Hardware y acceso

- Jetson: `ssh -i ~/.ssh/id_ed25519_jetson labiot@172.16.118.114`. `sudo` pide contraseña.
- Disco interno eMMC de 57 GB; datos y venv en la SSD NVMe montada en `/mnt/ssd` (`~/felipe` y `~/LuisaEv3` son enlaces simbólicos a ella).
- Servicios: `freeflow_detector` (detector), `mediamtx` (video), `ollama` (modelos LLM locales; la ruta de modelos la define `OLLAMA_MODELS` en el servicio).
- Cámara RTSP en la LAN del laboratorio; antena RFID por TCP (puerto 49152 por defecto).
