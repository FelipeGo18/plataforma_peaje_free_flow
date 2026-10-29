"""Configuración del detector del pórtico, leída de variables de entorno (.env)."""

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

RAIZ = Path(__file__).resolve().parent.parent
load_dotenv(RAIZ / ".env")

Zona = tuple[float, float, float, float]   # x1, y1, x2, y2 como fracción del ancho y el alto


def _obligatoria(nombre: str) -> str:
    valor = os.getenv(nombre)
    if not valor:
        raise RuntimeError(f"Falta la variable de entorno {nombre} (ver .env.example)")
    return valor


def _bool(nombre: str, defecto: bool) -> bool:
    return os.getenv(nombre, str(defecto)).strip().lower() in ("1", "true", "si", "sí", "yes")


def leer_zona(texto: str) -> Zona:
    try:
        x1, y1, x2, y2 = (float(v) for v in texto.split(","))
    except ValueError:
        raise RuntimeError(f"ZONA debe ser x1,y1,x2,y2 en fracciones de 0 a 1 (llegó {texto!r})") from None
    if not (0 <= x1 < x2 <= 1 and 0 <= y1 < y2 <= 1):
        raise RuntimeError(f"ZONA fuera de rango: {texto!r}")
    return x1, y1, x2, y2


def zona_a_texto(zona: Zona) -> str:
    return ",".join(f"{v:.3f}" for v in zona)


def guardar_zona(zona: Zona) -> Path:
    """Escribe ZONA en el .env (reemplaza la línea si ya existe) para el próximo arranque."""
    env = RAIZ / ".env"
    lineas = env.read_text(encoding="utf-8").splitlines() if env.exists() else []
    lineas = [l for l in lineas if not l.startswith("ZONA=")] + [f"ZONA={zona_a_texto(zona)}"]
    env.write_text("\n".join(lineas) + "\n", encoding="utf-8")
    return env


@dataclass(frozen=True)
class Config:
    fuente: str               # URL RTSP del stream principal o ruta a un video
    modelo_vehiculos: str
    modelo_placas: str
    ocr_modelo: str
    backend_url: str
    portico_id: str
    portico_key: str
    simulacion: bool          # True: guarda los eventos en disco y no llama al backend
    salida_dir: Path
    buffer_seg: float         # segundos de video en alta resolución guardados en memoria
    imgsz_vehiculos: int
    imgsz_placa: int
    conf_vehiculo: float
    conf_placa: float
    zona: Zona                # zona de captura (ROI): solo ahí se detecta y se toman las fotos
    zona_max_seg: float       # si un vehículo lleva esto dentro de la zona, se dispara sin esperar a que salga
    sentido: str              # "sube" (vehículo de espaldas), "baja" (de frente) o "ambos"
    max_recortes: int         # recortes de placa que pasan al OCR
    min_votos: int            # lecturas válidas mínimas para aceptar una placa
    conf_min_lectura: float   # por debajo, el tránsito va a revisión manual
    guardar_recortes: bool    # depuración: guarda la foto del cruce y los recortes de placa
    disparo: str              # "vehiculo" (normal) o "placa" (sigue la placa misma)
    cooldown_seg: float       # deduplicación local de la misma placa
    backend_timeout_seg: float  # espera por respuesta; Render gratis tarda hasta ~1 min en despertar
    panel_puerto: int         # WebSocket del panel web (0 = apagado)
    panel_token: str          # si no está vacío, el panel lo exige para cambiar la zona


def cargar_config(fuente: str | None = None, simulacion: bool | None = None) -> Config:
    modelo_por_defecto = os.getenv("MODEL_PATH", "")
    sim = _bool("MODO_SIMULACION", False) if simulacion is None else simulacion
    sentido = os.getenv("SENTIDO", "sube")
    if sentido not in ("sube", "baja", "ambos"):
        raise RuntimeError("SENTIDO debe ser sube, baja o ambos")
    disparo = os.getenv("DISPARO", "vehiculo")
    if disparo not in ("vehiculo", "placa"):
        raise RuntimeError("DISPARO debe ser vehiculo o placa")
    buffer_seg = float(os.getenv("BUFFER_SEG", "3"))
    zona_max_seg = float(os.getenv("ZONA_MAX_SEG", "2"))
    # Las fotos del paso por la zona salen del buffer: tienen que caber en él
    if zona_max_seg > buffer_seg - 0.5:
        raise RuntimeError("ZONA_MAX_SEG debe ser al menos 0.5 s menor que BUFFER_SEG")
    return Config(
        fuente=fuente or _obligatoria("CAMARA_RTSP_URL"),
        modelo_vehiculos=os.getenv("MODEL_VEHICULOS_PATH") or _obligatoria("MODEL_PATH"),
        modelo_placas=os.getenv("MODEL_PLACAS_PATH") or modelo_por_defecto or _obligatoria("MODEL_PATH"),
        ocr_modelo=os.getenv("OCR_MODEL", "cct-s-v2-global-model"),
        backend_url=os.getenv("BACKEND_URL", "") if sim else _obligatoria("BACKEND_URL"),
        portico_id=_obligatoria("PORTICO_ID"),
        portico_key=os.getenv("PORTICO_KEY", ""),
        simulacion=sim,
        salida_dir=Path(os.getenv("SALIDA_DIR", str(RAIZ / "salida"))),
        buffer_seg=buffer_seg,
        imgsz_vehiculos=int(os.getenv("IMGSZ_VEHICULOS", "960")),
        imgsz_placa=int(os.getenv("IMGSZ_PLACA", "640")),
        conf_vehiculo=float(os.getenv("CONF_VEHICULO", "0.3")),
        conf_placa=float(os.getenv("CONF_PLACA", "0.25")),
        zona=leer_zona(os.getenv("ZONA", "0,0.4,1,1")),
        zona_max_seg=zona_max_seg,
        sentido=sentido,
        max_recortes=int(os.getenv("MAX_RECORTES", "8")),
        min_votos=int(os.getenv("MIN_VOTOS", "2")),
        conf_min_lectura=float(os.getenv("CONF_MIN_LECTURA", "0.6")),
        guardar_recortes=_bool("GUARDAR_RECORTES", False),
        disparo=disparo,
        cooldown_seg=float(os.getenv("COOLDOWN_PLACA_SEG", "30")),
        backend_timeout_seg=float(os.getenv("BACKEND_TIMEOUT_SEG", "60")),
        panel_puerto=int(os.getenv("PANEL_PUERTO", "0")),
        panel_token=os.getenv("PANEL_TOKEN", ""),
    )
