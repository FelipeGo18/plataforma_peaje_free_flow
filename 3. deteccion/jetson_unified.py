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
import os
from ultralytics import YOLO
from fast_plate_ocr import LicensePlateRecognizer

# Cargar variables de entorno si existe archivo .env
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass  # dotenv no instalado, usar valores por defecto

# ── Configuración ─────────────────────────────────────────────────────────────
VIDEO_PATH   = os.getenv("VIDEO_PATH", "/home/labiot/felipe/yolo-alpr/placas_procesado_720p.mp4")
MODEL_PATH   = os.getenv("MODEL_PATH", "/home/labiot/felipe/yolo-alpr/entrenamiento1280x1280/runs/detect/train6/weights/best.pt")
MEDIA_MTX_IP = os.getenv("MEDIA_MTX_IP", "100.105.1.63")
CAMARA_ID    = os.getenv("CAMARA_ID", "camara1")
RTSP_URL     = f"rtsp://{MEDIA_MTX_IP}:8554/{CAMARA_ID}"
MEDIAMTX_API = f"http://{MEDIA_MTX_IP}:8889/v3/paths/list"

SUPABASE_URL      = os.getenv("SUPABASE_URL", "https://gwmteezsgsswercbmlji.supabase.co")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd3bXRlZXpzZ3Nzd2VyY2JtbGppIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcxNjIwODIsImV4cCI6MjA5MjczODA4Mn0.MnFMLhIP8FhGqR05i1Ik9uWPnTu7SwsqFgeEdW4BAF8")
SUPABASE_HEADERS  = {
    "apikey":        SUPABASE_ANON_KEY,
    "Authorization": f"Bearer {SUPABASE_ANON_KEY}",
    "Content-Type":  "application/json",
    "Prefer":        "return=minimal",
}

# Cooldown: segundos mínimos entre reportes de la misma placa
COOLDOWN_SEG  = int(os.getenv("COOLDOWN_SEG", "5"))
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

# Mapeo de tipo de vehículo a categoría tarifaria (Clasificación oficial Colombia)
# NOTA: La clasificación real I-V se basa en:
#   - Cat I: Eje trasero llanta SENCILLA (requiere inspección física)
#   - Cat II: Eje trasero llanta DOBLE
# Como la cámara no puede detectar tipo de llanta confiablemente,
# usamos aproximaciones por tipo de vehículo:
CATEGORIA_TARIFARIA = {
    "Moto": "MOTO",       # Exenta (Ley 769/2002)
    "Carro": "I",         # Asumimos llanta sencilla (mayoría de autos)
    "Taxi": "I",          # Llanta sencilla
    "Vehículo": "I",      # Default llanta sencilla
    "Bus": "II",          # Siempre doble llanta
    "Camión": "II",       # Camiones 2 ejes con doble llanta
    "Bicicleta": "MOTO"   # Exenta
}

# Configuración del Backend
BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:5087/api/transitos")
PORTICO_ID = os.getenv("PORTICO_ID", "P-PRINCIPAL")

def post_to_backend(placa, confianza, tipo_vehiculo, imagen_url=None):
    """
    Envía la detección al backend para procesar el tránsito y cobro.

    NOTA: La categoría enviada es solo una ESTIMACIÓN visual para infracciones.
    Para vehículos registrados, el backend usará la categoría de la BD.
    """
    import uuid
    from datetime import datetime

    # Mapear tipo de vehículo detectado a categoría tarifaria (solo para infracciones)
    # Para vehículos registrados, el backend ignora esto y usa la categoría de la BD
    categoria_estimada = CATEGORIA_TARIFARIA.get(tipo_vehiculo, "II")  # Default categoría II

    payload = {
        "transitoId": str(uuid.uuid4()),
        "porticoId": PORTICO_ID,
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "placa": {
            "texto": placa,
            "confianza": float(confianza),
            "imagenUrl": imagen_url
        },
        "categoriaVehicular": categoria_estimada  # Estimación visual (solo para infracciones)
    }

    try:
        response = requests.post(
            BACKEND_URL,
            json=payload,
            timeout=10
        )
        if response.status_code in [200, 201]:
            data = response.json()
            print(f"  ✓ Backend: {placa} → Estado: {data.get('estado')} | Monto: ${data.get('monto')} | User: {data.get('userId', 'NO REGISTRADO')} | Categoría: {categoria_estimada}")
        else:
            print(f"  ✗ Error Backend [{response.status_code}]: {response.text}")
    except Exception as e:
        print(f"  ✗ Error de conexión al Backend: {e}")

# Mantengo el nombre anterior para no romper el bucle principal, pero llamo al backend
def enviar_deteccion(placa, confianza, tipo) -> None:
    threading.Thread(target=post_to_backend, args=(placa, confianza, tipo), daemon=True).start()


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


def lanzar_ffmpeg_directo() -> subprocess.Popen:
    """Lanza ffmpeg leyendo el MP4 directamente (sin pasar por Python) en loop infinito."""
    cmd = [
        "ffmpeg",
        "-re",
        "-stream_loop", "-1",
        "-i", VIDEO_PATH,
        "-c:v", "copy",          # NO procesamos nada, solo copiamos los datos
        "-f", "rtsp",
        "-rtsp_transport", "tcp",
        RTSP_URL,
    ]
    print(f"[ffmpeg] Iniciando stream directo: {' '.join(cmd)}")
    return subprocess.Popen(cmd, stderr=None)


def hay_espectadores() -> bool:
    """Consulta la API de MediaMTX en el PC para ver si alguien está viendo el stream."""
    try:
        # Usamos autenticación básica para acceder a la API del PC
        resp = requests.get(MEDIAMTX_API, timeout=1)
        if resp.status_code == 200:
            data = resp.json()
            # En esta versión de la API, buscamos la cámara en la lista de 'items'
            for item in data.get("items", []):
                if item.get("name") == CAMARA_ID:
                    readers = item.get("readers", [])
                    count = len(readers)
                    if count > 0:
                        print(f"[DEBUG API] Espectadores detectados: {count}")
                    return count > 0
        else:
            print(f"[DEBUG API] Error {resp.status_code} al consultar API")
    except Exception as e:
        print(f"[DEBUG API] No se pudo conectar al PC ({MEDIA_MTX_IP}): {e}")
    return False


def main():
    print(f"[INFO] Cargando YOLO: {MODEL_PATH}")
    model = YOLO(MODEL_PATH)

    print("[INFO] Cargando OCR...")
    ocr = LicensePlateRecognizer("cct-s-v2-global-model")

    ultimo_reporte: dict[str, float] = {}

    # ── Arrancar ffmpeg leyendo el MP4 directamente (fluido, sin Python) ──────
    ffmpeg_proc = lanzar_ffmpeg_directo()

    print("[INFO] Stream iniciado. Corriendo YOLO+OCR en paralelo...")

    # ── Bucle YOLO: lee el video en loop para detección solamente ─────────────
    clases_impresas = False
    while True:
        cap = cv2.VideoCapture(VIDEO_PATH)
        if not cap.isOpened():
            print("[ERROR] No se pudo abrir el video para YOLO.")
            break

        fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
        # Procesar solo 1 de cada N frames para no sobrecargar
        YOLO_SKIP = 3  # analiza 1 frame de cada 3
        frame_count = 0

        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break

            frame_count += 1
            if frame_count % YOLO_SKIP != 0:
                continue

            resultados = model.predict(frame, verbose=False, iou=0.3, conf=0.5)
            resultado  = resultados[0]

            if not clases_impresas:
                clases_impresas = True
                clases_frame = set(resultado.names[int(b.cls[0])] for b in resultado.boxes)
                print(f"[DEBUG] Clases detectadas: {clases_frame}")

            for box in resultado.boxes:
                clase = resultado.names[int(box.cls[0])]
                if clase != "placa":
                    continue

                x1, y1, x2, y2 = map(int, box.xyxy[0])
                conf = float(box.conf[0])

                recorte = frame[max(0, y1-5):y2+5, max(0, x1-5):x2+5]
                if recorte.size == 0:
                    continue

                predicciones = ocr.run(recorte)
                if not predicciones:
                    continue

                texto = (predicciones[0].plate or "").strip().upper()
                if len(texto) < 3:
                    continue

                ahora = time.time()
                if ahora - ultimo_reporte.get(texto, 0) >= COOLDOWN_SEG:
                    ultimo_reporte[texto] = ahora
                    tipo     = detectar_vehiculo(resultado, (x1, y1, x2, y2))
                    conf_pct = round(conf * 100, 2)
                    print(f"[DETECCIÓN] {texto}  conf={conf_pct}%  tipo={tipo}")
                    enviar_deteccion(texto, conf_pct, tipo)

            # Rearrancar ffmpeg si murió
            if ffmpeg_proc.poll() is not None:
                print("[STREAM] ffmpeg murió, relanzando...")
                ffmpeg_proc = lanzar_ffmpeg_directo()

        cap.release()
        print("[INFO] Loop YOLO reiniciando...")

    ffmpeg_proc.terminate()


if __name__ == "__main__":
    main()
