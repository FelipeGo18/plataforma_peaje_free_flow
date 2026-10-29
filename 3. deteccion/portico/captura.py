"""Captura del stream principal y buffer en memoria de los últimos segundos.

Con RTSP el hilo lee sin parar y el procesamiento toma siempre el fotograma más
reciente. Con un archivo de video se procesan todos los fotogramas en orden y la
hora se simula a partir de los fps, para que las pruebas sean repetibles.
"""

import logging
import os
import threading
import time
from collections import deque
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path

import cv2
import numpy as np

os.environ.setdefault("OPENCV_FFMPEG_CAPTURE_OPTIONS", "rtsp_transport;tcp")

log = logging.getLogger("portico.captura")


@dataclass(frozen=True)
class Fotograma:
    idx: int
    hora: datetime        # hora de captura en UTC (RN-05)
    imagen: np.ndarray    # BGR a resolución completa


class Captura(threading.Thread):
    def __init__(self, fuente: str, buffer_seg: float) -> None:
        super().__init__(name="captura", daemon=True)
        self.fuente = fuente
        self.es_archivo = Path(fuente).is_file()
        self.cap = self._abrir()
        self.fps = self.cap.get(cv2.CAP_PROP_FPS) or 20.0
        self._buf: deque[Fotograma] = deque(maxlen=int(buffer_seg * self.fps) + 1)
        self._cond = threading.Condition()
        self._consumido = -1
        self._detener = threading.Event()
        self.terminado = False

    def _abrir(self) -> cv2.VideoCapture:
        cap = cv2.VideoCapture(self.fuente, cv2.CAP_FFMPEG)
        if not cap.isOpened():
            raise RuntimeError("No se pudo abrir la fuente de video (revisa CAMARA_RTSP_URL)")
        return cap

    def run(self) -> None:
        inicio = datetime.now(timezone.utc)
        idx = 0
        while not self._detener.is_set():
            ret, img = self.cap.read()
            if not ret:
                if self.es_archivo:
                    with self._cond:
                        self.terminado = True
                        self._cond.notify_all()
                    return
                log.warning("Sin fotogramas. Reconectando...")
                self.cap.release()
                time.sleep(3)
                try:
                    self.cap = self._abrir()
                except RuntimeError as e:
                    log.error("%s", e)
                continue
            if self.es_archivo:
                hora = inicio + timedelta(seconds=idx / self.fps)
            else:
                hora = datetime.now(timezone.utc)
            with self._cond:
                # Con archivo no se adelanta más de 2 fotogramas al procesamiento
                while self.es_archivo and idx - self._consumido > 2 and not self._detener.is_set():
                    self._cond.wait()
                self._buf.append(Fotograma(idx, hora, img))
                self._cond.notify_all()
            idx += 1

    def detener(self) -> None:
        """Para el hilo antes de liberar la cámara (evita el abort de FFmpeg al salir)."""
        self._detener.set()
        with self._cond:
            self._cond.notify_all()
        if self.is_alive():
            self.join(timeout=5)
        self.cap.release()

    def siguiente(self, ultimo_idx: int, timeout: float = 1.0) -> Fotograma | None:
        """Siguiente fotograma a procesar (en orden con archivo, el más reciente con RTSP)."""
        with self._cond:
            fin = time.monotonic() + timeout
            while not (self._buf and self._buf[-1].idx > ultimo_idx) and not self.terminado:
                restante = fin - time.monotonic()
                if restante <= 0:
                    return None
                self._cond.wait(restante)
            if not self._buf or self._buf[-1].idx <= ultimo_idx:
                return None
            if self.es_archivo:
                f = next(f for f in self._buf if f.idx > ultimo_idx)
            else:
                f = self._buf[-1]
            self._consumido = f.idx
            self._cond.notify_all()
            return f

    def rango(self, desde: int, hasta: int) -> list[Fotograma]:
        """Fotogramas guardados con idx entre desde y hasta (incluidos)."""
        with self._cond:
            return [f for f in self._buf if desde <= f.idx <= hasta]
