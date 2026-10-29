"""Lectura de la placa a partir de las fotos en alta resolución de un vehículo.

Para cada foto: recorta el vehículo, detecta la placa, puntúa el recorte por
tamaño y nitidez. Los mejores recortes pasan al OCR y el texto final se vota
carácter por carácter, ponderado por la confianza de cada carácter.
"""

import logging
import re
from collections import defaultdict
from dataclasses import dataclass, field

import cv2
import numpy as np
from fast_plate_ocr import LicensePlateRecognizer
from ultralytics import YOLO

from .captura import Fotograma
from .config import Config
from .vehiculos import CLASES_PLACA, Caja, zona_en_px

log = logging.getLogger("portico.placas")

PLACA_RE = re.compile(r"^([A-Z]{3}[0-9]{3}|[A-Z]{3}[0-9]{2}[A-Z])$")   # carro ABC123, moto ABC12D
_NUM_A_LETRA = {"0": "O", "1": "I", "2": "Z", "5": "S", "8": "B", "6": "G", "7": "T"}
_LETRA_A_NUM = {v: k for k, v in _NUM_A_LETRA.items()}


@dataclass
class Candidato:
    fotograma: Fotograma
    recorte: np.ndarray
    puntaje: float


@dataclass
class Lectura:
    texto: str | None           # None si no hubo consenso
    confianza: float            # 0..1
    votos: int
    evidencia: np.ndarray | None  # mejor recorte del vehículo
    foto: Fotograma | None = None  # foto completa de la que salió el mejor recorte
    recortes: list[tuple[np.ndarray, str]] = field(default_factory=list)  # (recorte, texto del OCR)


def corregir_placa(texto: str) -> str | None:
    """Normaliza el texto del OCR y corrige confusiones letra/número por posición."""
    t = re.sub(r"[^A-Z0-9]", "", texto.upper())
    if len(t) != 6:
        return None
    letras = "".join(_NUM_A_LETRA.get(c, c) for c in t[:3])
    numeros = "".join(_LETRA_A_NUM.get(c, c) for c in t[3:5])
    t = letras + numeros + t[5]
    return t if PLACA_RE.match(t) else None


def _ampliar(caja: Caja, forma: tuple[int, ...], margen: float) -> Caja:
    x1, y1, x2, y2 = caja
    dx, dy = (x2 - x1) * margen, (y2 - y1) * margen
    h, w = forma[:2]
    return max(0, int(x1 - dx)), max(0, int(y1 - dy)), min(w, int(x2 + dx)), min(h, int(y2 + dy))


class LectorPlacas:
    def __init__(self, cfg: Config) -> None:
        self.cfg = cfg
        self.modelo = YOLO(cfg.modelo_placas)
        self.clases = [i for i, n in self.modelo.names.items() if n.lower() in CLASES_PLACA]
        if not self.clases:
            raise RuntimeError("El modelo de placas no tiene una clase de placa")
        self.ocr = LicensePlateRecognizer(cfg.ocr_modelo)
        self._gris = getattr(self.ocr.config, "image_color_mode", "rgb") == "grayscale"

    def leer(self, fotogramas: list[Fotograma], cajas: dict[int, Caja], etiqueta: str) -> Lectura:
        candidatos = [c for f in fotogramas if (c := self._candidato(f, cajas[f.idx]))]
        if not candidatos:
            return Lectura(None, 0.0, 0, None)
        candidatos.sort(key=lambda c: c.puntaje, reverse=True)
        mejores = candidatos[: self.cfg.max_recortes]
        evidencia = self._recorte_vehiculo(mejores[0].fotograma, cajas)

        preds = self.ocr.run([self._preparar(c.recorte) for c in mejores], return_confidence=True)
        if self.cfg.guardar_recortes:
            self._guardar_recortes(etiqueta, mejores, [p.plate for p in preds], cajas)
        detalle = {"foto": mejores[0].fotograma,
                   "recortes": [(c.recorte, p.plate or "") for c, p in zip(mejores, preds)]}
        lecturas = []
        for p in preds:
            texto = corregir_placa(p.plate or "")
            if texto and p.char_probs is not None:
                lecturas.append((texto, np.asarray(p.char_probs, dtype=float)[:6]))
        log.info("OCR: %d recortes, lecturas válidas %s",
                 len(mejores), [t for t, _ in lecturas])
        if len(lecturas) < min(self.cfg.min_votos, len(mejores)):
            return Lectura(None, 0.0, len(lecturas), evidencia, **detalle)

        # Voto por posición: suma de la confianza de cada carácter
        texto, confs = "", []
        for i in range(6):
            pesos: dict[str, float] = defaultdict(float)
            for t, probs in lecturas:
                pesos[t[i]] += float(probs[i])
            ganador, peso = max(pesos.items(), key=lambda kv: kv[1])
            texto += ganador
            confs.append(peso / len(lecturas))
        confianza = round(float(np.mean(confs)), 4)
        # Lecturas que no coinciden entre sí dan confianza baja: mejor revisión manual
        if not PLACA_RE.match(texto) or confianza < self.cfg.conf_min_lectura:
            log.info("Sin consenso: %s conf=%.2f", texto, confianza)
            return Lectura(None, confianza, len(lecturas), evidencia, **detalle)
        return Lectura(texto, confianza, len(lecturas), evidencia, **detalle)

    def _candidato(self, f: Fotograma, caja: Caja) -> Candidato | None:
        if self.cfg.disparo == "placa":
            # La caja seguida ya es la placa: se recorta directo de la foto completa
            px1, py1, px2, py2 = _ampliar(caja, f.imagen.shape, 0.08)
            recorte, conf = f.imagen[py1:py2, px1:px2], 1.0
        else:
            x1, y1, x2, y2 = _ampliar(caja, f.imagen.shape, 0.05)
            vehiculo = f.imagen[y1:y2, x1:x2]
            if vehiculo.size == 0:
                return None
            r = self.modelo.predict(vehiculo, imgsz=self.cfg.imgsz_placa, conf=self.cfg.conf_placa,
                                    classes=self.clases, verbose=False)[0]
            if len(r.boxes) == 0:
                return None
            i = int(r.boxes.conf.argmax())
            px1, py1, px2, py2 = _ampliar(tuple(int(v) for v in r.boxes.xyxy[i]), vehiculo.shape, 0.08)
            recorte, conf = vehiculo[py1:py2, px1:px2], float(r.boxes.conf[i])
        if recorte.size == 0:
            return None
        nitidez = cv2.Laplacian(cv2.cvtColor(recorte, cv2.COLOR_BGR2GRAY), cv2.CV_64F).var()
        ancho = px2 - px1
        puntaje = conf * min(ancho, 300) * np.log1p(nitidez)
        return Candidato(f, recorte, puntaje)

    def _preparar(self, recorte: np.ndarray) -> np.ndarray:
        if self._gris:
            return cv2.cvtColor(recorte, cv2.COLOR_BGR2GRAY)
        return cv2.cvtColor(recorte, cv2.COLOR_BGR2RGB)

    def _guardar_recortes(self, etiqueta: str, mejores: list[Candidato],
                          textos: list[str], cajas: dict[int, Caja]) -> None:
        """Depuración: foto completa con la caja y la zona, y los recortes que leyó el OCR."""
        destino = self.cfg.salida_dir / "recortes" / etiqueta
        destino.mkdir(parents=True, exist_ok=True)
        f = mejores[0].fotograma
        foto = f.imagen.copy()
        x1, y1, x2, y2 = cajas[f.idx]
        zx1, zy1, zx2, zy2 = zona_en_px(self.cfg.zona, foto.shape[1], foto.shape[0])
        cv2.rectangle(foto, (x1, y1), (x2, y2), (0, 255, 0), 4)
        cv2.rectangle(foto, (zx1, zy1), (zx2, zy2), (0, 0, 255), 4)
        cv2.imwrite(str(destino / f"foto_completa_{foto.shape[1]}x{foto.shape[0]}.jpg"), foto)
        for i, (c, texto) in enumerate(zip(mejores, textos), start=1):
            limpio = re.sub(r"[^A-Z0-9]", "", (texto or "").upper()) or "vacio"
            cv2.imwrite(str(destino / f"placa_{i}_{limpio}_{c.recorte.shape[1]}px.jpg"), c.recorte)

    @staticmethod
    def _recorte_vehiculo(f: Fotograma, cajas: dict[int, Caja]) -> np.ndarray:
        x1, y1, x2, y2 = _ampliar(cajas[f.idx], f.imagen.shape, 0.1)
        return f.imagen[y1:y2, x1:x2]
