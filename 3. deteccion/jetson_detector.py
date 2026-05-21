"""
jetson_detector.py
──────────────────
Arquitectura de 3 hilos independientes con colas (Producer/Consumer):

  Hilo 1 — CAPTURA:    lee frames del RTSP sin bloquear
  Hilo 2 — INFERENCE:  YOLO + OCR sobre cada frame (no bloquea la captura)
  Hilo 3 — DISPLAY:    muestra el preview (no bloquea nada)

Uso:
    # Terminal 1 — stream de video (opcional, si usas archivo local)
    ffmpeg -re -stream_loop -1 -i placas_procesado_720p.mp4 \
           -c:v copy -f rtsp -rtsp_transport tcp rtsp://172.16.112.156:8554/camara1

    # Terminal 2 — detecciones
    python3 jetson_detector.py
"""

import os
import ssl
import cv2
import time
import json
import threading
import queue
import uuid
import paho.mqtt.client as mqtt
from ultralytics import YOLO
from fast_plate_ocr import LicensePlateRecognizer

# ── Configuración ─────────────────────────────────────────────────────────────
VIDEO_PATH  = os.getenv("VIDEO_PATH", "rtsp://admin:Reolink2025@172.16.34.53/h264Preview_01_main")
MODEL_PATH  = os.getenv("MODEL_PATH", "/home/labiot/felipe/yolo-alpr/entrenamiento1280x1280/runs/detect/train6/weights/best.pt")
PORTICO_ID  = os.getenv("PORTICO_ID", "portico-norte-1")

# ── AWS IoT Core MQTT ─────────────────────────────────────────────────────────
# Configurar con las variables de entorno o rutas directas a los certificados
MQTT_HOST       = os.getenv("MQTT_HOST", "a3r3zq6tdidsil-ats.iot.us-east-2.amazonaws.com")
MQTT_PORT       = int(os.getenv("MQTT_PORT", "8883"))   # 8883 = TLS en AWS IoT Core
MQTT_TOPIC      = "freeflow/camara"
MQTT_CLIENT_ID  = os.getenv("MQTT_CLIENT_ID", f"jetson-camara-{uuid.uuid4().hex[:6]}")
# Rutas a los certificados descargados de AWS IoT Core
MQTT_CA_CERT    = os.getenv("MQTT_CA_CERT",     "/home/labiot/certs/AmazonRootCA1.pem")
MQTT_CERT_FILE  = os.getenv("MQTT_CERT_FILE",   "/home/labiot/certs/device.pem.crt")
MQTT_KEY_FILE   = os.getenv("MQTT_KEY_FILE",    "/home/labiot/certs/private.pem.key")

# ── Stream MediaMTX (si aplica en producción) ─────────────────────────────────
MEDIAMTX_HOST  = os.getenv("MEDIAMTX_HOST", "localhost")
MEDIAMTX_RTSP  = f"rtsp://{MEDIAMTX_HOST}:8554/camara1"
STREAM_WIDTH    = 1280
STREAM_HEIGHT   = 720
STREAM_FPS      = 25

# Cooldown: no reportar la misma placa dentro de este tiempo (segundos)
COOLDOWN_SEG = 5
QUEUE_MAXSIZE = 2
# ──────────────────────────────────────────────────────────────────────────────

# ── Colas entre hilos ─────────────────────────────────────────────────────────
raw_queue     = queue.Queue(maxsize=QUEUE_MAXSIZE)
display_queue = queue.Queue(maxsize=QUEUE_MAXSIZE)
stream_queue  = queue.Queue(maxsize=4)
stop_event    = threading.Event()

# ── Estado global: última placa detectada (para overlay persistente) ───────────
_ultima_placa  = ""
_ultimo_ts     = 0.0
_lock_placa    = threading.Lock()

# ── Cliente MQTT → AWS IoT Core (TLS con certificado X.509) ──────────────────
def _crear_mqtt_client() -> mqtt.Client:
    client = mqtt.Client(client_id=MQTT_CLIENT_ID, protocol=mqtt.MQTTv311)
    client.tls_set(
        ca_certs=MQTT_CA_CERT,
        certfile=MQTT_CERT_FILE,
        keyfile=MQTT_KEY_FILE,
        tls_version=ssl.PROTOCOL_TLS_CLIENT,
    )
    client.on_connect    = lambda c, u, f, rc: print(f"[MQTT] Conectado a AWS IoT Core (rc={rc})")
    client.on_disconnect = lambda c, u, rc:    print(f"[MQTT] Desconectado (rc={rc})")
    client.connect_async(MQTT_HOST, MQTT_PORT, keepalive=60)
    client.loop_start()
    return client

_mqtt_client = _crear_mqtt_client()


def enviar_deteccion(placa: str, confianza: float | None = None, tipo_vehiculo: str | None = None):
    """Publica la detección en AWS IoT Core via MQTT. Única fuente de verdad: MQTT es primario."""
    tipo_str = f" [{tipo_vehiculo}]" if tipo_vehiculo else ""
    print(f"[PLACA DETECTADA] {placa}{tipo_str}  conf={confianza}%")

    mqtt_payload = json.dumps({
        "placa":     placa,
        "porticoId": PORTICO_ID,
        "confianza": confianza or 0.0,
        "categoria": tipo_vehiculo,
        "imagenUrl": None,
    })

    def _enviar():
        try:
            result = _mqtt_client.publish(MQTT_TOPIC, mqtt_payload, qos=1)
            if result.rc == mqtt.MQTT_ERR_SUCCESS:
                print(f"[ENVÍO] {placa} → AWS IoT Core ✓")
            else:
                print(f"[ERROR] MQTT rc={result.rc} — {placa} NO enviada")
        except Exception as e:
            print(f"[ERROR] MQTT excepción: {e}")

    threading.Thread(target=_enviar, daemon=True).start()


# ── Clases de vehículos ───────────────────────────────────────────────────────
VEHICULO_CLASES = {
    "carro": "Carro", "moto": "Moto", "motocicleta": "Moto",
    "bus": "Bus", "camion": "Camión", "camión": "Camión",
    "vehiculo": "Vehículo", "vehículo": "Vehículo", "taxi": "Taxi",
    "truck": "Camión", "car": "Carro", "motorcycle": "Moto",
    "bicycle": "Bicicleta", "bicicleta": "Bicicleta",
}


def detectar_tipo_vehiculo(resultado, placa_box):
    """Busca el vehículo cuya caja contenga o esté más cerca de la placa."""
    px1, py1, px2, py2 = placa_box
    mejor_clase = None
    mejor_area  = 0
    for box in resultado.boxes:
        clase = resultado.names[int(box.cls[0])]
        if clase not in VEHICULO_CLASES:
            continue
        vx1, vy1, vx2, vy2 = map(int, box.xyxy[0])
        ix1, iy1 = max(px1, vx1), max(py1, vy1)
        ix2, iy2 = min(px2, vx2), min(py2, vy2)
        if ix2 > ix1 and iy2 > iy1:
            area = (ix2 - ix1) * (iy2 - iy1)
            if area > mejor_area:
                mejor_area  = area
                mejor_clase = VEHICULO_CLASES[clase]
    return mejor_clase


# ═══════════════════════════════════════════════════════════════
# HILO 1 — CAPTURA
# Lee frames del RTSP tan rápido como puede y los pone en raw_queue.
# Si la cola está llena, descarta el frame más viejo (siempre frames frescos).
# ═══════════════════════════════════════════════════════════════
def hilo_stream():
    """Corre a FPS fijo. Si no hay frame nuevo repite el último → sin gaps en HLS."""
    import subprocess

    cmd = [
        "ffmpeg", "-y",
        "-f", "rawvideo", "-vcodec", "rawvideo",
        "-pix_fmt", "bgr24",
        "-s", f"{STREAM_WIDTH}x{STREAM_HEIGHT}",
        "-r", str(STREAM_FPS),
        "-i", "pipe:0",
        "-c:v", "libx264",
        "-preset", "ultrafast",
        "-tune", "zerolatency",
        "-pix_fmt", "yuv420p",
        "-g", str(STREAM_FPS),
        "-bf", "0",
        "-f", "rtsp",
        "-rtsp_transport", "tcp",
        MEDIAMTX_RTSP,
    ]

    proc = None

    def _start():
        nonlocal proc
        print(f"[STREAM] Conectando a MediaMTX: {MEDIAMTX_RTSP}")
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)

    _start()

    last_frame   = None
    frame_interval = 1.0 / STREAM_FPS

    while not stop_event.is_set():
        t0 = time.monotonic()

        # Drena la cola: nos quedamos solo con el frame más reciente
        try:
            while True:
                last_frame = stream_queue.get_nowait()
        except queue.Empty:
            pass  # last_frame sigue siendo el anterior

        if last_frame is not None:
            buf = cv2.resize(last_frame, (STREAM_WIDTH, STREAM_HEIGHT))
            try:
                proc.stdin.write(buf.tobytes())
            except (BrokenPipeError, OSError):
                print("[STREAM] Pipe rota — reconectando en 5s...")
                try:
                    proc.stdin.close()
                    proc.wait(timeout=2)
                except Exception:
                    pass
                time.sleep(5)
                _start()

        # Espera el resto del intervalo para mantener FPS estable
        wait = frame_interval - (time.monotonic() - t0)
        if wait > 0:
            time.sleep(wait)

    try:
        proc.stdin.close()
        proc.wait(timeout=3)
    except Exception:
        pass
    print("[STREAM] Hilo detenido.")


def hilo_captura():
    while not stop_event.is_set():
        print(f"[CAPTURA] Conectando a la cámara/stream en: {VIDEO_PATH}")
        cap = cv2.VideoCapture(VIDEO_PATH)

        # Si falla el método por defecto, intentar con CAP_FFMPEG
        if not cap.isOpened():
            cap = cv2.VideoCapture(VIDEO_PATH, cv2.CAP_FFMPEG)

        if cap.isOpened():
            cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
            cap.set(cv2.CAP_PROP_OPEN_TIMEOUT_MSEC, 5000)
        else:
            print("[CAPTURA] No se pudo conectar al stream. Reintentando en 5s...")
            time.sleep(5)
            continue

        print("[CAPTURA] Stream RTSP conectado con éxito.")

        while cap.isOpened() and not stop_event.is_set():
            ret, frame = cap.read()
            if not ret:
                print("[CAPTURA] Stream perdido — reconectando en 3s...")
                time.sleep(3)
                break  # sale del loop interno → reconecta

            # Descarta el frame más viejo si la cola está llena
            # para que la inferencia siempre use el frame más reciente
            if raw_queue.full():
                try:
                    raw_queue.get_nowait()
                except queue.Empty:
                    pass

            try:
                raw_queue.put_nowait(frame)
            except queue.Full:
                pass  # descartado, la siguiente iteración trae otro

        cap.release()

    print("[CAPTURA] Hilo detenido.")


# ═══════════════════════════════════════════════════════════════
# HILO 2 — INFERENCIA (YOLO + OCR)
# Consume frames de raw_queue, corre la detección y pone el
# frame anotado en display_queue.
# ═══════════════════════════════════════════════════════════════
def hilo_inferencia(model, ocr):
    global _ultima_placa, _ultimo_ts
    ultimo_reporte: dict[str, float] = {}
    INFER_INTERVAL  = 0.15   # corre YOLO máximo cada 150ms (~6-7fps)
    BBOX_PERSIST_S  = 3.0    # mantiene el bounding box visible por 3 segundos
    last_infer      = 0.0

    # Estado para bbox persistente
    ultimo_bbox: tuple | None = None   # (x1,y1,x2,y2,texto,conf,tipo)
    ultimo_bbox_t = 0.0

    while not stop_event.is_set():
        try:
            frame = raw_queue.get(timeout=1.0)
        except queue.Empty:
            continue

        now = time.time()
        if now - last_infer < INFER_INTERVAL:
            continue  # descarta frame, espera al siguiente
        last_infer = now

        # ── Inferencia YOLO ──────────────────────────────────────────
        resultados = model.predict(frame, verbose=False)
        resultado  = resultados[0]
        display    = frame.copy()
        placa_detectada = False

        for box in resultado.boxes:
            clase = resultado.names[int(box.cls[0])]
            if clase != "placa":
                continue

            x1, y1, x2, y2 = map(int, box.xyxy[0])
            recorte = frame[max(0, y1-5):y2+5, max(0, x1-5):x2+5]
            if recorte.size == 0:
                continue

            # ── OCR ──────────────────────────────────────────────────
            predicciones = ocr.run(recorte)
            if not predicciones:
                continue
            texto = predicciones[0].plate
            if not texto or len(texto) < 3:
                continue

            texto         = texto.strip().upper()
            confianza_pct = round(float(box.conf[0]) * 100, 2)
            tipo          = detectar_tipo_vehiculo(resultado, (x1, y1, x2, y2))

            # ── Anotación visual ─────────────────────────────────────
            en_cooldown = (now - ultimo_reporte.get(texto, 0)) < COOLDOWN_SEG
            color = (0, 165, 255) if en_cooldown else (0, 255, 0)  # naranja | verde

            # Bounding box con grosor visible
            cv2.rectangle(display, (x1, y1), (x2, y2), color, 3)

            # Fondo semitransparente para el texto
            label = f"{texto}  {confianza_pct}%"
            if tipo:
                label += f"  [{tipo}]"
            if en_cooldown:
                label += "  cooldown"
            (tw, th), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.7, 2)
            cv2.rectangle(display, (x1, y1 - th - 14), (x1 + tw + 6, y1), color, -1)
            cv2.putText(display, label, (x1 + 3, y1 - 6),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 0), 2)

            # Actualizar bbox persistente
            ultimo_bbox   = (x1, y1, x2, y2, texto, confianza_pct, tipo)
            ultimo_bbox_t = now
            placa_detectada = True

            if en_cooldown:
                continue

            ultimo_reporte[texto] = now
            with _lock_placa:
                _ultima_placa = texto
                _ultimo_ts    = now
            enviar_deteccion(texto, confianza_pct, tipo)

        # ── Bbox persistente: muestra el último por 3 segundos ────────────────
        if not placa_detectada and ultimo_bbox and (now - ultimo_bbox_t) < BBOX_PERSIST_S:
            x1, y1, x2, y2, texto, conf, tipo = ultimo_bbox
            color = (100, 100, 220)   # azul suave (indica que es el último, no actual)
            cv2.rectangle(display, (x1, y1), (x2, y2), color, 2)
            lbl = f"{texto} {conf}% (último)"
            (tw, th), _ = cv2.getTextSize(lbl, cv2.FONT_HERSHEY_SIMPLEX, 0.6, 2)
            cv2.rectangle(display, (x1, y1 - th - 12), (x1 + tw + 4, y1), color, -1)
            cv2.putText(display, lbl, (x1 + 2, y1 - 5),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)

        # ── Overlay siempre visible: timestamp + última placa ─────────────────
        h, w = display.shape[:2]
        ts_str = time.strftime("%H:%M:%S")

        # Barra superior semi-transparente
        overlay = display.copy()
        cv2.rectangle(overlay, (0, 0), (w, 40), (0, 0, 0), -1)
        cv2.addWeighted(overlay, 0.5, display, 0.5, 0, display)

        cv2.putText(display, f"FreeFlow  {ts_str}",
                    (10, 27), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (0, 200, 255), 2)

        with _lock_placa:
            ultima = _ultima_placa
            diff_s = int(now - _ultimo_ts) if _ultima_placa else -1

        if ultima:
            status_txt = f"Detectada: {ultima}  ({diff_s}s)"
            cv2.putText(display, status_txt,
                        (w - 320, 27), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 150), 2)

        # ── Manda el frame anotado a display y stream (colas separadas) ──
        for q in (display_queue, stream_queue):
            if q.full():
                try:
                    q.get_nowait()
                except queue.Empty:
                    pass
            try:
                q.put_nowait(display)
            except queue.Full:
                pass

    print("[INFERENCIA] Hilo detenido.")


# ═══════════════════════════════════════════════════════════════
# HILO 3 — DISPLAY
# DEBE correr en el hilo principal de Python (restricción de OpenCV/macOS/X11).
# Se llama desde main(), no como Thread.
# ═══════════════════════════════════════════════════════════════
def loop_display():
    """Corre en el hilo principal. Soporta modo Headless y ventana gráfica si hay DISPLAY."""
    if os.getenv("DISPLAY") is None:
        print("[DISPLAY] Corriendo en modo HEADLESS (sin interfaz gráfica / SSH).")
        try:
            while not stop_event.is_set():
                time.sleep(1)
        except KeyboardInterrupt:
            stop_event.set()
        return

    print("[DISPLAY] Corriendo en modo GUI (Interfaz Gráfica). Presiona 'q' en la ventana para salir.")
    while not stop_event.is_set():
        try:
            frame = display_queue.get(timeout=0.05)
            preview = cv2.resize(frame, (1280, 720))
            cv2.imshow("FreeFlow - Deteccion de Placas", preview)
        except queue.Empty:
            pass  # no hay frame nuevo, sólo refrescamos la ventana

        if cv2.waitKey(1) & 0xFF == ord('q'):
            stop_event.set()
            break

    cv2.destroyAllWindows()
    print("[DISPLAY] Ventana cerrada.")


# ═══════════════════════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════════════════════
def main():
    print(f"[INFO] Cargando modelo YOLO: {MODEL_PATH}")
    model = YOLO(MODEL_PATH)
    ocr   = LicensePlateRecognizer("cct-s-v2-global-model")

    print(f"[INFO] MQTT broker: {MQTT_HOST}:{MQTT_PORT}")

    # Arranca los hilos de fondo
    t_captura    = threading.Thread(target=hilo_captura,                      daemon=True, name="Captura")
    t_inferencia = threading.Thread(target=hilo_inferencia, args=(model, ocr), daemon=True, name="Inferencia")
    t_stream     = threading.Thread(target=hilo_stream,                        daemon=True, name="Stream")

    t_captura.start()
    t_inferencia.start()
    t_stream.start()

    print("[INFO] Hilos iniciados. Presiona 'q' en la ventana para salir.")

    # Display corre en el hilo principal (requerimiento de OpenCV en Linux/Jetson)
    loop_display()

    # Espera cierre limpio
    stop_event.set()
    t_captura.join(timeout=5)
    t_inferencia.join(timeout=5)
    t_stream.join(timeout=5)
    _mqtt_client.loop_stop()
    print("[INFO] Programa finalizado.")


if __name__ == "__main__":
    main()
