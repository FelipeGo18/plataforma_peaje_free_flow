"""
jetson_unified.py
─────────────────
Pipeline unificado: YOLO + OCR + Stream RTSP + Detecciones a Supabase.

Un solo script controla todo. Cada frame procesado por YOLO se envía al
stream Y sus detecciones van a Supabase al mismo tiempo → sincronía perfecta.

Uso:
    python3 jetson_unified.py

Reemplaza:
    - El comando ffmpeg manual
    - jetson_detector.py
"""

import cv2
import subprocess
import threading
import time
import requests
from ultralytics import YOLO
from fast_plate_ocr import LicensePlateRecognizer

# ── Configuración ─────────────────────────────────────────────────────────────
VIDEO_PATH   = "/home/labiot/felipe/yolo-alpr/placas_procesado_720p.mp4"
MODEL_PATH   = "/home/labiot/felipe/yolo-alpr/entrenamiento1280x1280/runs/detect/train6/weights/best.pt"
MEDIA_MTX_IP = "172.16.112.156"
CAMARA_ID    = "camara1"
RTSP_URL     = f"rtsp://{MEDIA_MTX_IP}:8554/{CAMARA_ID}"

SUPABASE_URL      = "https://gwmteezsgsswercbmlji.supabase.co"
SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd3bXRlZXpzZ3Nzd2VyY2JtbGppIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcxNjIwODIsImV4cCI6MjA5MjczODA4Mn0.MnFMLhIP8FhGqR05i1Ik9uWPnTu7SwsqFgeEdW4BAF8"
SUPABASE_HEADERS  = {
    "apikey":        SUPABASE_ANON_KEY,
    "Authorization": f"Bearer {SUPABASE_ANON_KEY}",
    "Content-Type":  "application/json",
    "Prefer":        "return=minimal",
}

# Cooldown: segundos mínimos entre reportes de la misma placa
COOLDOWN_SEG  = 5
# ─────────────────────────────────────────────────────────────────────────────

# Clases de vehículos del modelo YOLO (entrenado con etiquetas en español)
VEHICULO_CLASES = {
    # Español (modelo personalizado)
    "carro":       "Carro",
    "moto":        "Moto",
    "motocicleta": "Moto",
    "bus":         "Bus",
    "camion":      "Camión",
    "camión":      "Camión",
    "vehiculo":    "Vehículo",
    "vehículo":    "Vehículo",
    "taxi":        "Taxi",
    "truck":       "Camión",
    # Inglés (por si el modelo usa COCO)
    "car":         "Carro",
    "motorcycle":  "Moto",
    "bicycle":     "Bicicleta",
    "bicicleta":   "Bicicleta",
}


def enviar_deteccion(placa: str, confianza: float | None, tipo: str | None) -> None:
    """POST a Supabase en hilo separado — nunca bloquea el loop de video."""
    def _post():
        try:
            resp = requests.post(
                f"{SUPABASE_URL}/rest/v1/detecciones",
                headers=SUPABASE_HEADERS,
                json={
                    "camara_id":     CAMARA_ID,
                    "placa":         placa,
                    "confianza":     confianza,
                    "tipo_vehiculo": tipo,
                },
                timeout=3,
            )
            estado = "✓" if resp.status_code in (200, 201) else f"✗ {resp.status_code}"
            tipo_str = f" [{tipo}]" if tipo else ""
            print(f"  → Supabase {estado}  {placa}{tipo_str}  {confianza}%")
        except Exception as e:
            print(f"  → Supabase ERROR: {e}")

    threading.Thread(target=_post, daemon=True).start()


def detectar_vehiculo(resultado, placa_box: tuple[int, int, int, int]) -> str | None:
    """
    Encuentra el vehículo más cercano a la placa.
    Estrategia: busca la caja de vehículo cuyo centro esté más cerca
    del centro de la placa (funciona aunque las cajas no se solapen).
    """
    px1, py1, px2, py2 = placa_box
    # Centro de la placa
    pcx = (px1 + px2) / 2
    pcy = (py1 + py2) / 2

    mejor_clase = None
    menor_dist  = float("inf")

    for b in resultado.boxes:
        clase = resultado.names[int(b.cls[0])].lower().strip()
        if clase not in VEHICULO_CLASES:
            continue
        vx1, vy1, vx2, vy2 = map(int, b.xyxy[0])
        # Centro del vehículo
        vcx = (vx1 + vx2) / 2
        vcy = (vy1 + vy2) / 2
        # Distancia euclidiana
        dist = ((pcx - vcx) ** 2 + (pcy - vcy) ** 2) ** 0.5
        if dist < menor_dist:
            menor_dist  = dist
            mejor_clase = VEHICULO_CLASES[clase]

    # Solo asignar si hay un vehículo razonablemente cerca (< 500 px)
    return mejor_clase if menor_dist < 500 else None


def lanzar_ffmpeg(width: int, height: int, fps: float) -> subprocess.Popen:
    """Inicia ffmpeg leyendo frames crudos desde stdin y publicando a MediaMTX."""
    cmd = [
        "ffmpeg", "-y",
        "-f", "rawvideo",
        "-pixel_format", "bgr24",
        "-video_size", f"{width}x{height}",
        "-framerate", str(fps),
        "-i", "pipe:0",          # ← frames vienen de Python (stdin)
        "-c:v", "libx264",
        "-preset", "ultrafast",
        "-tune", "zerolatency",
        "-pix_fmt", "yuv420p",
        "-f", "rtsp",
        "-rtsp_transport", "tcp",
        RTSP_URL,
    ]
    print(f"[ffmpeg] {' '.join(cmd)}")
    return subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)


def main():
    print(f"[INFO] Cargando YOLO: {MODEL_PATH}")
    model = YOLO(MODEL_PATH)

    print("[INFO] Cargando OCR...")
    ocr = LicensePlateRecognizer("cct-s-v2-global-model")

    ultimo_reporte: dict[str, float] = {}
    ffmpeg_proc: subprocess.Popen | None = None

    while True:
        cap = cv2.VideoCapture(VIDEO_PATH)
        if not cap.isOpened():
            print("[ERROR] No se pudo abrir el video.")
            break

        width  = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        fps    = cap.get(cv2.CAP_PROP_FPS) or 25.0
        frame_interval = 1.0 / fps

        # Lanzar (o relanzar) ffmpeg al inicio de cada loop
        if ffmpeg_proc is None or ffmpeg_proc.poll() is not None:
            ffmpeg_proc = lanzar_ffmpeg(width, height, fps)
            print(f"[INFO] ffmpeg PID={ffmpeg_proc.pid}  →  {RTSP_URL}")

        print(f"[INFO] Procesando: {width}x{height} @ {fps}fps")

        while cap.isOpened():
            t0 = time.time()
            ret, frame = cap.read()
            if not ret:
                break  # fin del archivo → reiniciar loop

            # ── YOLO ──────────────────────────────────────────────────────────
            resultados = model.predict(frame, verbose=False)
            resultado  = resultados[0]

            # DEBUG (solo primer frame) — muestra las clases que detecta el modelo
            if not hasattr(main, '_clases_impresas'):
                main._clases_impresas = True
                clases_frame = set(resultado.names[int(b.cls[0])] for b in resultado.boxes)
                print(f"[DEBUG] Clases detectadas en primer frame: {clases_frame}")
                print(f"[DEBUG] Todas las clases del modelo: {list(resultado.names.values())}")

            for box in resultado.boxes:
                clase = resultado.names[int(box.cls[0])]
                if clase != "placa":
                    continue

                x1, y1, x2, y2 = map(int, box.xyxy[0])
                conf = float(box.conf[0])

                # Dibujar anotación en el frame
                cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2)

                # ── OCR ───────────────────────────────────────────────────────
                recorte = frame[max(0, y1-5):y2+5, max(0, x1-5):x2+5]
                if recorte.size == 0:
                    continue

                predicciones = ocr.run(recorte)
                if not predicciones:
                    continue

                texto = (predicciones[0].plate or "").strip().upper()
                if len(texto) < 3:
                    continue

                # Anotar placa en frame
                cv2.putText(
                    frame, texto,
                    (x1, max(y1 - 8, 0)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2,
                )

                # ── Enviar a Supabase (con cooldown) ─────────────────────────
                ahora = time.time()
                if ahora - ultimo_reporte.get(texto, 0) >= COOLDOWN_SEG:
                    ultimo_reporte[texto] = ahora
                    tipo      = detectar_vehiculo(resultado, (x1, y1, x2, y2))
                    conf_pct  = round(conf * 100, 2)
                    print(f"[DETECCIÓN] {texto}  conf={conf_pct}%  tipo={tipo}")
                    enviar_deteccion(texto, conf_pct, tipo)

            # ── Escribir frame a ffmpeg ────────────────────────────────────────
            try:
                ffmpeg_proc.stdin.write(frame.tobytes())
            except BrokenPipeError:
                print("[WARN] ffmpeg cerró el pipe — relanzando...")
                ffmpeg_proc = lanzar_ffmpeg(width, height, fps)

            # Mantener el ritmo real del video
            elapsed = time.time() - t0
            sleep_t = frame_interval - elapsed
            if sleep_t > 0:
                time.sleep(sleep_t)

        cap.release()
        print("[INFO] Video terminado — reiniciando bucle...")

    if ffmpeg_proc:
        ffmpeg_proc.stdin.close()
        ffmpeg_proc.wait()


if __name__ == "__main__":
    main()
