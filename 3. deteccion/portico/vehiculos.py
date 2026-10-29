"""Detección y seguimiento de vehículos dentro de la zona de captura (ROI), y disparo.

El YOLO solo mira el recorte de la zona: ignora lo que pasa fuera y, con el mismo
imgsz, ve los vehículos con más resolución. Un vehículo está "en la zona" cuando el
centro de su borde inferior (donde va la placa) cae dentro. Se dispara cuando sale
de la zona, cuando se pierde estando dentro o cuando lleva ZONA_MAX_SEG en ella; las
fotos para la placa son todos los fotogramas en que estuvo dentro.
"""

from collections import Counter
from dataclasses import dataclass, field

from ultralytics import YOLO

from .captura import Fotograma
from .config import Config, Zona

# Clase del modelo -> categoría tarifaria estimada (RN-09). Cubre el modelo propio
# (carro, camioneta...) y COCO (car, truck...). Una cámara no distingue llanta
# sencilla/doble ni cuenta ejes (RN-08): es solo una estimación.
CATEGORIA_POR_CLASE = {
    "motocicleta": "MOTO", "motorcycle": "MOTO",
    "carro": "I", "car": "I", "camioneta": "I",
    "bus": "II",
    "camion": "II", "truck": "II",
}

CLASES_PLACA = ("placa", "plate", "license_plate")

Caja = tuple[int, int, int, int]

# Movimiento vertical mínimo (fracción de la altura) para juzgar el sentido
_MOVIMIENTO_MIN = 0.02


def zona_en_px(zona: Zona, ancho: int, alto: int) -> Caja:
    x1, y1, x2, y2 = zona
    return int(x1 * ancho), int(y1 * alto), int(x2 * ancho), int(y2 * alto)


@dataclass
class Pista:
    id: int
    cajas: dict[int, Caja] = field(default_factory=dict)   # idx del fotograma -> caja
    clases: Counter = field(default_factory=Counter)
    en_zona: list[int] = field(default_factory=list)       # idx de los fotogramas dentro de la zona
    y_entrada: float = 0.0
    y_ultima: float = 0.0
    dentro: bool = False
    disparada: bool = False
    ultimo_idx: int = -1

    @property
    def categoria(self) -> str | None:
        if not self.clases:
            return None
        return CATEGORIA_POR_CLASE.get(self.clases.most_common(1)[0][0])


class SeguidorVehiculos:
    def __init__(self, cfg: Config, fps: float) -> None:
        self.cfg = cfg
        # DISPARO=placa: se sigue la placa misma (pruebas sin vehículo, o respaldo si
        # el detector no reconoce el vehículo). La categoría queda sin estimar.
        if cfg.disparo == "placa":
            self.modelo, validas = YOLO(cfg.modelo_placas), CLASES_PLACA
        else:
            self.modelo, validas = YOLO(cfg.modelo_vehiculos), CATEGORIA_POR_CLASE
        self.clases = [i for i, n in self.modelo.names.items() if n.lower() in validas]
        if not self.clases:
            raise RuntimeError(f"El modelo no tiene ninguna de las clases {tuple(validas)}")
        self.zona = cfg.zona
        self.pistas: dict[int, Pista] = {}
        self._olvido = int(cfg.buffer_seg * fps)
        self._max_zona = max(1, int(cfg.zona_max_seg * fps))
        self._perdida = max(1, int(0.3 * fps))
        self._reiniciar = False

    def cambiar_zona(self, zona: Zona) -> None:
        """Nueva zona en caliente: las coordenadas del recorte cambian, se reinicia el seguimiento."""
        self.zona = zona
        self.pistas.clear()
        self._reiniciar = True

    def actualizar(self, f: Fotograma) -> list[Pista]:
        """Sigue los vehículos del fotograma y devuelve los que terminaron su paso por la zona."""
        h, w = f.imagen.shape[:2]
        zx1, zy1, zx2, zy2 = zona_en_px(self.zona, w, h)
        res = self.modelo.track(
            f.imagen[zy1:zy2, zx1:zx2], imgsz=self.cfg.imgsz_vehiculos, conf=self.cfg.conf_vehiculo,
            classes=self.clases, persist=not self._reiniciar, tracker="bytetrack.yaml", verbose=False,
        )[0]
        self._reiniciar = False
        disparos = []
        vistas = set()
        if res.boxes.id is not None:
            for caja, tid, cls in zip(res.boxes.xyxy.cpu().numpy(),
                                      res.boxes.id.int().tolist(),
                                      res.boxes.cls.int().tolist()):
                x1, y1, x2, y2 = int(caja[0]) + zx1, int(caja[1]) + zy1, int(caja[2]) + zx1, int(caja[3]) + zy1
                p = self.pistas.setdefault(tid, Pista(tid))
                vistas.add(tid)
                p.cajas[f.idx] = (x1, y1, x2, y2)
                p.clases[self.modelo.names[cls].lower()] += 1
                p.ultimo_idx = f.idx
                # Punto de referencia: centro del borde inferior (donde va la placa)
                cx, cy = (x1 + x2) / 2, y2
                # Caja cortada por el borde inferior de la zona: la placa no se ve entera, no cuenta
                dentro = zx1 <= cx <= zx2 and zy1 <= cy < zy2 - max(2, h // 100)
                if dentro and not p.disparada:
                    if not p.en_zona:
                        p.y_entrada = cy / h
                    p.en_zona.append(f.idx)
                    p.y_ultima = cy / h
                    if len(p.en_zona) >= self._max_zona:
                        disparos.append(self._disparar(p))
                elif p.dentro and not p.disparada:
                    disparos.append(self._disparar(p))   # salió de la zona
                p.dentro = dentro
        for tid, p in list(self.pistas.items()):
            if tid in vistas:
                continue
            # Perdido estando dentro (p. ej. sale por el borde de la imagen): dispara con lo que hay
            if p.dentro and not p.disparada and f.idx - p.ultimo_idx >= self._perdida:
                disparos.append(self._disparar(p))
            if f.idx - p.ultimo_idx > self._olvido:
                del self.pistas[tid]
        return [p for p in disparos if p is not None]

    def _disparar(self, p: Pista) -> Pista | None:
        p.disparada = True
        if not p.en_zona:
            return None
        # Sentido: se descarta solo si se movió claramente al revés (quieto cuenta, p. ej. una placa en el celular)
        dy = p.y_ultima - p.y_entrada
        if self.cfg.sentido == "sube" and dy > _MOVIMIENTO_MIN:
            return None
        if self.cfg.sentido == "baja" and dy < -_MOVIMIENTO_MIN:
            return None
        return p
