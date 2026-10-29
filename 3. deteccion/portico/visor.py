"""Ventanas para ver el pipeline en la pantalla de la Jetson (opción --ver).

"Portico - en vivo": video reducido con la zona de captura y los vehículos seguidos
(amarillo: fuera de la zona, azul: dentro y tomando fotos, verde: ya disparado).
Teclas: z redibuja la zona con el mouse, q sale.
"Portico - snap": en cada cruce, la foto en alta resolución tomada del buffer y
debajo los recortes de placa que pasaron al OCR con lo que leyó cada uno.
"""

import threading
import time

import cv2
import numpy as np

from .captura import Fotograma
from .config import Config, Zona
from .placas import Lectura
from .vehiculos import Caja, Pista, zona_en_px

VENTANA_VIVO = "Portico - en vivo"
VENTANA_SNAP = "Portico - snap"
ANCHO = 1280
FPS_PANTALLA = 12   # dibujar más seguido no aporta y le quita tiempo al detector
ROJO, VERDE, AMARILLO, AZUL, BLANCO, NEGRO = (0, 0, 255), (0, 220, 0), (0, 220, 255), (255, 160, 0), (255, 255, 255), (0, 0, 0)


def _texto(img: np.ndarray, texto: str, xy: tuple[int, int], escala: float = 0.8,
           color: tuple[int, int, int] = BLANCO) -> None:
    cv2.putText(img, texto, xy, cv2.FONT_HERSHEY_SIMPLEX, escala, NEGRO, 5, cv2.LINE_AA)
    cv2.putText(img, texto, xy, cv2.FONT_HERSHEY_SIMPLEX, escala, color, 2, cv2.LINE_AA)


class Visor:
    def __init__(self, cfg: Config) -> None:
        self.cfg = cfg
        self._snap: np.ndarray | None = None
        self._lock = threading.Lock()
        self._ultimo = "Esperando un cruce..."
        self._t, self._n, self._fps = time.monotonic(), 0, 0.0
        self._dibujado = 0.0
        cv2.namedWindow(VENTANA_VIVO, cv2.WINDOW_NORMAL)
        cv2.resizeWindow(VENTANA_VIVO, ANCHO, int(ANCHO * 9 / 16))

    def mostrar(self, f: Fotograma, pistas: list[Pista], zona: Zona) -> str | None:
        """Dibuja el fotograma actual. Devuelve la tecla pulsada si es q o z."""
        self._n += 1
        if time.monotonic() - self._t >= 1:
            self._fps, self._n, self._t = self._n / (time.monotonic() - self._t), 0, time.monotonic()
        if time.monotonic() - self._dibujado < 1 / FPS_PANTALLA:
            return self._tecla()
        self._dibujado = time.monotonic()
        esc = ANCHO / f.imagen.shape[1]
        img = cv2.resize(f.imagen, None, fx=esc, fy=esc, interpolation=cv2.INTER_NEAREST)
        # Fuera de la zona se oscurece: ahí no se detecta nada
        zx1, zy1, zx2, zy2 = zona_en_px(zona, img.shape[1], img.shape[0])
        oscuro = cv2.convertScaleAbs(img, alpha=0.4)
        oscuro[zy1:zy2, zx1:zx2] = img[zy1:zy2, zx1:zx2]
        img = oscuro
        cv2.rectangle(img, (zx1 + 1, zy1 + 1), (zx2 - 2, zy2 - 2), ROJO, 2)
        _texto(img, f"ZONA DE CAPTURA ({self.cfg.sentido})   z: dibujar otra", (zx1 + 8, zy1 + 26), 0.65, ROJO)
        for p in pistas:
            if f.idx not in p.cajas:
                continue
            x1, y1, x2, y2 = (int(v * esc) for v in p.cajas[f.idx])
            color = VERDE if p.disparada else AZUL if p.dentro else AMARILLO
            cv2.rectangle(img, (x1, y1), (x2, y2), color, 2)
            _texto(img, f"#{p.id} {p.categoria or '?'}", (x1, max(20, y1 - 8)), 0.6, color)
        alto, ancho = f.imagen.shape[:2]
        _texto(img, f"{ancho}x{alto}  detector {self._fps:.1f} fps  |  disparo por {self.cfg.disparo.upper()}", (10, 30))
        _texto(img, self._ultimo, (10, img.shape[0] - 15), 0.9, VERDE)
        cv2.imshow(VENTANA_VIVO, img)
        with self._lock:
            snap, self._snap = self._snap, None
        if snap is not None:
            cv2.namedWindow(VENTANA_SNAP, cv2.WINDOW_NORMAL)
            cv2.resizeWindow(VENTANA_SNAP, snap.shape[1], snap.shape[0])
            cv2.imshow(VENTANA_SNAP, snap)
        return self._tecla()

    @staticmethod
    def _tecla() -> str | None:
        tecla = cv2.waitKey(1) & 0xFF
        return chr(tecla) if tecla in (ord("q"), ord("z")) else None

    def elegir_zona(self, f: Fotograma, actual: Zona) -> Zona | None:
        """Pausa el video y deja dibujar la zona con el mouse. None si se cancela."""
        alto, ancho = f.imagen.shape[:2]
        esc = ANCHO / ancho
        img = cv2.resize(f.imagen, None, fx=esc, fy=esc, interpolation=cv2.INTER_LINEAR)
        zx1, zy1, zx2, zy2 = zona_en_px(actual, img.shape[1], img.shape[0])
        cv2.rectangle(img, (zx1, zy1), (zx2, zy2), ROJO, 1)
        _texto(img, "Arrastra la zona donde se lee la placa. Enter: guardar  c: cancelar", (10, 30), 0.7, AMARILLO)
        x, y, w, h = cv2.selectROI(VENTANA_VIVO, img, showCrosshair=False, fromCenter=False)
        if w < 20 or h < 20:
            return None
        sx, sy = img.shape[1], img.shape[0]
        return (round(x / sx, 3), round(y / sy, 3), round(min(x + w, sx) / sx, 3), round(min(y + h, sy) / sy, 3))

    def snap(self, lectura: Lectura, cajas: dict[int, Caja], vehiculo: int) -> None:
        """Arma la imagen del cruce (se llama desde el hilo de placas)."""
        if lectura.foto is None:
            resumen = f"#{vehiculo}: sin placa detectada"
            with self._lock:
                self._ultimo = resumen
            return
        f = lectura.foto
        alto, ancho = f.imagen.shape[:2]
        esc = ANCHO / ancho
        foto = cv2.resize(f.imagen, None, fx=esc, fy=esc, interpolation=cv2.INTER_AREA)
        x1, y1, x2, y2 = (int(v * esc) for v in cajas[f.idx])
        cv2.rectangle(foto, (x1, y1), (x2, y2), VERDE, 3)
        if lectura.texto:
            resumen = f"#{vehiculo}: {lectura.texto}  conf {lectura.confianza:.2f}  votos {lectura.votos}"
        else:
            resumen = f"#{vehiculo}: sin consenso -> revision manual"
        _texto(foto, f"SNAP del buffer {ancho}x{alto}", (10, 35), 1.0)
        _texto(foto, resumen, (10, 75), 1.0, VERDE if lectura.texto else ROJO)

        # Fila de recortes de placa con lo que leyó el OCR en cada uno
        alto_fila, celdas = 130, []
        for recorte, texto in lectura.recortes:
            h, w = recorte.shape[:2]
            celda = cv2.resize(recorte, (max(1, int(w * 100 / h)), 100))
            celda = cv2.copyMakeBorder(celda, 30, 0, 4, 4, cv2.BORDER_CONSTANT, value=NEGRO)
            _texto(celda, f"{texto or '-'} ({w}px)", (6, 22), 0.55)
            celdas.append(celda)
        fila = np.zeros((alto_fila, ANCHO, 3), np.uint8)
        if celdas:
            tira = np.hstack(celdas)
            if tira.shape[1] > ANCHO:
                tira = cv2.resize(tira, (ANCHO, int(tira.shape[0] * ANCHO / tira.shape[1])))
            fila[: tira.shape[0], : tira.shape[1]] = tira
        with self._lock:
            self._snap = np.vstack([foto, fila])
            self._ultimo = resumen

    def cerrar(self) -> None:
        cv2.destroyAllWindows()
