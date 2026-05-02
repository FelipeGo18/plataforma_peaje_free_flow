import cv2
import threading
import queue
import subprocess
import numpy as np
import requests
from ultralytics import YOLO
from fast_plate_ocr import LicensePlateRecognizer

# ── Configuración del servidor ──────────────────────────────────────────────
MEDIA_MTX_IP  = "172.16.112.156"
API_BASE_URL  = "http://172.16.112.156:5087/api"   # C# backend
CAMARA_ID     = "camara1"

def enviar_deteccion(placa: str, confianza: float | None = None):
    """Envía la placa detectada al backend C# → Supabase → Frontend (Realtime)."""
    try:
        requests.post(
            f"{API_BASE_URL}/detecciones",
            json={"camaraId": CAMARA_ID, "placa": placa, "confianza": confianza},
            timeout=1,   # no bloquear el pipeline de video
        )
    except Exception:
        pass  # si el backend no responde, el stream sigue igual
# ────────────────────────────────────────────────────────────────────────────

VIDEO_PATH = "/home/labiot/felipe/yolo-alpr/videos_pruebas/placas_muestra_3.mkv"
MODEL_PATH = "/home/labiot/felipe/yolo-alpr/entrenamiento1280x1280/runs/detect/train6/weights/best.pt"
RTSP_URL = f"rtsp://{MEDIA_MTX_IP}:8554/{CAMARA_ID}"
QUEUE_SIZE = 30

class LectorVideo(threading.Thread):
    def __init__(self, video_path, frame_queue, stop_event):
        super().__init__()
        self.video_path = video_path
        self.frame_queue = frame_queue
        self.stop_event = stop_event

    def run(self):
        import time
        frame_interval = 1.0 / 25.0  # 25 fps = 40ms per frame
        
        while not self.stop_event.is_set():
            cap = cv2.VideoCapture(self.video_path)
            while cap.isOpened() and not self.stop_event.is_set():
                start_time = time.time()
                ret, frame = cap.read()
                if not ret:
                    break
                try:
                    self.frame_queue.put(frame, timeout=1)
                except queue.Full:
                    continue
                # Maintain frame pacing
                elapsed = time.time() - start_time
                sleep_time = frame_interval - elapsed
                if sleep_time > 0:
                    time.sleep(sleep_time)
            cap.release()
            if not self.stop_event.is_set():
                print("[INFO] Video loop restarting...")
        self.stop_event.set()

class ProcesadorYOLO(threading.Thread):
    def __init__(self, model_path, input_queue, output_queue, stop_event):
        super().__init__()
        self.model_path = model_path
        self.input_queue = input_queue
        self.output_queue = output_queue
        self.stop_event = stop_event

    def run(self):
        self.model = YOLO(self.model_path)
        while not self.stop_event.is_set() or not self.input_queue.empty():
            try:
                frame = self.input_queue.get(timeout=0.5)
            except queue.Empty:
                continue
            resultados = self.model.predict(frame, verbose=False)
            resultado = resultados[0]
            try:
                self.output_queue.put((frame, resultado), timeout=0.5)
            except queue.Full:
                pass
            self.input_queue.task_done()

class ProcesadorOCR(threading.Thread):
    def __init__(self, input_queue, output_queue, stop_event):
        super().__init__()
        self.input_queue = input_queue
        self.output_queue = output_queue
        self.stop_event = stop_event

    def run(self):
        self.ocr_model = LicensePlateRecognizer('cct-s-v2-global-model')
        while not self.stop_event.is_set() or not self.input_queue.empty():
            try:
                frame, resultado = self.input_queue.get(timeout=0.5)
            except queue.Empty:
                continue
            textos_detectados = []
            for box in resultado.boxes:
                if self.model_names(int(box.cls[0]), resultado.names) == "placa":
                    x1, y1, x2, y2 = map(int, box.xyxy[0])
                    recorte = frame[max(0, y1-5):y2+5, max(0, x1-5):x2+5]
                    if recorte.size > 0:
                        predicciones = self.ocr_model.run(recorte)
                        if predicciones:
                            texto_placa = predicciones[0].plate
                            if texto_placa and len(texto_placa) >= 3:
                                textos_detectados.append(((x1, y1), texto_placa))
                                # Enviar al backend para el log en tiempo real
                                confianza_pct = float(box.conf[0]) * 100
                                enviar_deteccion(texto_placa, round(confianza_pct, 2))
            try:
                self.output_queue.put((frame, resultado, textos_detectados), timeout=0.5)
            except queue.Full:
                pass
            self.input_queue.task_done()

    def model_names(self, cls_id, names_dict):
        return names_dict[cls_id]

def main():
    print(f"[INFO] Iniciando streaming RTSP a {RTSP_URL}")
    
    stop_event = threading.Event()
    cola_cruda = queue.Queue(maxsize=QUEUE_SIZE)
    cola_yolo_ocr = queue.Queue(maxsize=QUEUE_SIZE)
    cola_procesada = queue.Queue(maxsize=QUEUE_SIZE)

    lector = LectorVideo(VIDEO_PATH, cola_cruda, stop_event)
    yolo_worker = ProcesadorYOLO(MODEL_PATH, cola_cruda, cola_yolo_ocr, stop_event)
    ocr_worker = ProcesadorOCR(cola_yolo_ocr, cola_procesada, stop_event)

    lector.daemon = True
    yolo_worker.daemon = True
    ocr_worker.daemon = True
    
    lector.start()
    yolo_worker.start()
    ocr_worker.start()

    # FFmpeg command for RTSP streaming (higher quality)
    ffmpeg_cmd = [
        'ffmpeg',
        '-y',
        '-f', 'rawvideo',
        '-pix_fmt', 'bgr24',
        '-s', '1280x720',
        '-r', '25',
        '-i', '-',
        '-c:v', 'libx264',
        '-preset', 'veryfast',
        '-tune', 'zerolatency',
        '-pix_fmt', 'yuv420p',
        '-b:v', '3000k',
        '-maxrate', '4000k',
        '-bufsize', '6000k',
        '-g', '50',
        '-f', 'rtsp',
        '-rtsp_transport', 'tcp',
        RTSP_URL
    ]

    process = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE)

    while not stop_event.is_set() or not cola_procesada.empty():
        try:
            frame, resultado, textos_detectados = cola_procesada.get(timeout=0.1)
        except queue.Empty:
            continue

        frame_dibujado = resultado.plot()

        for origen, texto in textos_detectados:
            x, y = origen
            texto_mostrar = f"[{texto}]"
            fuente = cv2.FONT_HERSHEY_SIMPLEX
            escala = 1.5
            grosor = 3
            (ancho_texto, alto_texto), _ = cv2.getTextSize(texto_mostrar, fuente, escala, grosor)
            y_base = max(0, y - 10)
            cv2.rectangle(frame_dibujado, (x, y_base - alto_texto - 5), (x + ancho_texto, y_base + 5), (0, 0, 0), -1)
            cv2.putText(frame_dibujado, texto_mostrar, (x, y_base), fuente, escala, (0, 255, 255), grosor, cv2.LINE_AA)

        # Resize frame to match FFmpeg resolution and ensure contiguous memory
        try:
            frame_resized = cv2.resize(frame_dibujado, (1280, 720))
            frame_contiguous = np.ascontiguousarray(frame_resized)
            process.stdin.write(frame_contiguous.tobytes())
            process.stdin.flush()
        except Exception as e:
            print(f"[ERROR] Failed to write frame: {e}")
            break

        cola_procesada.task_done()

    process.stdin.close()
    process.wait()
    lector.join()
    yolo_worker.join()
    ocr_worker.join()

if __name__ == "__main__":
    main()
