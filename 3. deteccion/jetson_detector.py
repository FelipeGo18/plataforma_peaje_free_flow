"""
jetson_detector.py
──────────────────
Corre YOLO + OCR sobre el video y envía cada placa detectada al backend.
Corre en paralelo con el comando ffmpeg — NO maneja el streaming.

Uso:
    # Terminal 1 — stream de video
    ffmpeg -re -stream_loop -1 -i placas_procesado_720p.mp4 \
           -c:v copy -f rtsp -rtsp_transport tcp rtsp://172.16.112.156:8554/camara1

    # Terminal 2 — detecciones
    python3 jetson_detector.py
"""

import cv2
import time
import requests
import threading
from ultralytics import YOLO
from fast_plate_ocr import LicensePlateRecognizer

# ── Configuración ────────────────────────────────────────────────────────────
VIDEO_PATH   = "/home/labiot/felipe/yolo-alpr/placas_procesado_720p.mp4"
MODEL_PATH   = "/home/labiot/felipe/yolo-alpr/entrenamiento1280x1280/runs/detect/train6/weights/best.pt"
API_BASE_URL = "http://172.16.112.156:5087/api"
CAMARA_ID    = "camara1"

# ── Supabase (directo, sin pasar por el backend C#) ─────────────────────────
SUPABASE_URL      = "https://gwmteezsgsswercbmlji.supabase.co"
SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd3bXRlZXpzZ3Nzd2VyY2JtbGppIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcxNjIwODIsImV4cCI6MjA5MjczODA4Mn0.MnFMLhIP8FhGqR05i1Ik9uWPnTu7SwsqFgeEdW4BAF8"
SUPABASE_HEADERS  = {
    "apikey":        SUPABASE_ANON_KEY,
    "Authorization": f"Bearer {SUPABASE_ANON_KEY}",
    "Content-Type":  "application/json",
    "Prefer":        "return=minimal",
}

# Cuántos segundos mínimo esperar antes de volver a reportar la MISMA placa
COOLDOWN_SEG = 5
# ────────────────────────────────────────────────────────────────────────────


def enviar_deteccion(placa: str, confianza: float | None = None, tipo_vehiculo: str | None = None):
    """Inserta la placa directo en Supabase REST API (async, no bloquea el loop)."""
    def _post():
        try:
            resp = requests.post(
                f"{SUPABASE_URL}/rest/v1/detecciones",
                headers=SUPABASE_HEADERS,
                json={
                    "camara_id":     CAMARA_ID,
                    "placa":         placa,
                    "confianza":     confianza,
                    "tipo_vehiculo": tipo_vehiculo,
                },
                timeout=3,
            )
            if resp.status_code in (200, 201):
                tipo_str = f" [{tipo_vehiculo}]" if tipo_vehiculo else ""
                print(f"[DETECCIÓN] {placa}{tipo_str}  conf={confianza}%  ✓")
            else:
                print(f"[WARN] Supabase {resp.status_code}: {resp.text[:80]}")
        except Exception as e:
            print(f"[WARN] No se pudo enviar: {e}")

    threading.Thread(target=_post, daemon=True).start()


# Mapeo de clases YOLO a nombres legibles
VEHICULO_CLASES = {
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
    "car":         "Carro",
    "motorcycle":  "Moto",
    "bicycle":     "Bicicleta",
    "bicicleta":   "Bicicleta",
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
        # Calcular intersección
        ix1, iy1 = max(px1, vx1), max(py1, vy1)
        ix2, iy2 = min(px2, vx2), min(py2, vy2)
        if ix2 > ix1 and iy2 > iy1:
            area = (ix2 - ix1) * (iy2 - iy1)
            if area > mejor_area:
                mejor_area  = area
                mejor_clase = VEHICULO_CLASES[clase]

    return mejor_clase  # None si no se encontró vehículo asociado


def main():
    print(f"[INFO] Cargando modelo YOLO: {MODEL_PATH}")
    model = YOLO(MODEL_PATH)
    ocr   = LicensePlateRecognizer("cct-s-v2-global-model")

    # Cooldown: última vez que se reportó cada placa
    ultimo_reporte: dict[str, float] = {}

    print(f"[INFO] Iniciando detección sobre: {VIDEO_PATH}")
    print(f"[INFO] Enviando detecciones a:   {API_BASE_URL}/detecciones")

    while True:
        cap = cv2.VideoCapture(VIDEO_PATH)
        if not cap.isOpened():
            print("[ERROR] No se pudo abrir el video.")
            break

        fps = cap.get(cv2.CAP_PROP_FPS) or 25
        frame_interval = 1.0 / fps

        while cap.isOpened():
            t0 = time.time()
            ret, frame = cap.read()
            if not ret:
                break  # fin del video → reinicia el bucle

            # Inferencia YOLO
            resultados = model.predict(frame, verbose=False)
            resultado  = resultados[0]

            for box in resultado.boxes:
                clase = resultado.names[int(box.cls[0])]
                if clase != "placa":
                    continue

                x1, y1, x2, y2 = map(int, box.xyxy[0])
                recorte = frame[max(0, y1-5):y2+5, max(0, x1-5):x2+5]
                if recorte.size == 0:
                    continue

                predicciones = ocr.run(recorte)
                if not predicciones:
                    continue

                texto = predicciones[0].plate
                if not texto or len(texto) < 3:
                    continue

                texto = texto.strip().upper()
                ahora = time.time()

                # Deduplicación por cooldown
                if ahora - ultimo_reporte.get(texto, 0) < COOLDOWN_SEG:
                    continue

                ultimo_reporte[texto] = ahora
                confianza_pct = round(float(box.conf[0]) * 100, 2)
                tipo = detectar_tipo_vehiculo(resultado, (x1, y1, x2, y2))
                enviar_deteccion(texto, confianza_pct, tipo)

            # Mantener el ritmo del video real
            elapsed = time.time() - t0
            sleep_t = frame_interval - elapsed
            if sleep_t > 0:
                time.sleep(sleep_t)

        cap.release()
        print("[INFO] Video terminado — reiniciando bucle...")


if __name__ == "__main__":
    main()
