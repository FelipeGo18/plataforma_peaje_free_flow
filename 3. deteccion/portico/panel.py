"""Panel web del detector: WebSocket con lo que ve el pipeline, para dibujarlo en el navegador.

El video no pasa por aquí (lo entrega MediaMTX por WebRTC); este servidor solo manda
datos livianos: la zona, los recuadros del fotograma actual (fracciones 0-1) y cada
lectura de placa con sus recortes. El navegador puede cambiar la zona en caliente.

Mensajes (JSON), servidor -> cliente:
    hola    al conectar: pórtico, modo, zona, tamaño de la imagen y últimas lecturas
    cuadro  hasta FPS_CUADROS por segundo: hora, fps del detector y recuadros con su estado
    zona    cuando cambia la zona
    snap    cada lectura: placa (o null), confianza, votos, foto reducida y recortes en base64
    error   mensaje de error para el cliente que lo causó
Cliente -> servidor:
    {"tipo": "zona", "zona": [x1, y1, x2, y2], "token": "..."}   (token solo si PANEL_TOKEN está definido)
"""

import asyncio
import base64
import hmac
import json
import logging
import threading
import time
from collections import deque

import cv2
import numpy as np
from websockets.asyncio.server import ServerConnection, broadcast, serve

from .captura import Fotograma
from .config import Config, Zona, leer_zona
from .placas import Lectura
from .vehiculos import Caja, Pista, zona_en_px

log = logging.getLogger("portico.panel")
# Una conexión que se abre y se cierra sin hablar (sondeo de puerto) sale como traceback
# de handshake; las conexiones reales ya se registran abajo.
logging.getLogger("websockets.server").setLevel(logging.CRITICAL)

FPS_CUADROS = 15
MAX_SNAPS = 20
ANCHO_FOTO = 960
ANCHO_MAX_RECORTE = 400


def _jpeg(img: np.ndarray, calidad: int = 80) -> str:
    ok, buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, calidad])
    return "data:image/jpeg;base64," + base64.b64encode(buf.tobytes()).decode() if ok else ""


def _estado(p: Pista) -> str:
    return "disparada" if p.disparada else "dentro" if p.dentro else "fuera"


class Panel:
    def __init__(self, cfg: Config) -> None:
        self.cfg = cfg
        self.zona: Zona = cfg.zona
        self._clientes: set[ServerConnection] = set()
        self._snaps: deque[dict] = deque(maxlen=MAX_SNAPS)
        self._lock = threading.Lock()
        self._zona_pedida: Zona | None = None
        self._tamano = (0, 0)
        self._enviado = 0.0
        self._t, self._n, self._fps = time.monotonic(), 0, 0.0
        self._loop = asyncio.new_event_loop()
        self._parar: asyncio.Event | None = None
        self._hilo = threading.Thread(target=self._loop.run_until_complete, args=(self._servir(),),
                                      name="panel", daemon=True)

    # --- API para el pipeline (se llama desde sus hilos) ---

    def iniciar(self) -> None:
        self._hilo.start()

    def cerrar(self) -> None:
        if self._parar is not None:
            self._loop.call_soon_threadsafe(self._parar.set)
        self._hilo.join(timeout=3)

    def fotograma(self, f: Fotograma, pistas: list[Pista]) -> None:
        self._n += 1
        if time.monotonic() - self._t >= 1:
            self._fps, self._n, self._t = self._n / (time.monotonic() - self._t), 0, time.monotonic()
        alto, ancho = f.imagen.shape[:2]
        self._tamano = (ancho, alto)
        if not self._clientes or time.monotonic() - self._enviado < 1 / FPS_CUADROS:
            return
        self._enviado = time.monotonic()
        cajas = [{"id": p.id, "estado": _estado(p),
                  "caja": [round(v / d, 4) for v, d in zip(p.cajas[f.idx], (ancho, alto, ancho, alto))]}
                 for p in pistas if f.idx in p.cajas]
        self._enviar({"tipo": "cuadro", "hora": f.hora.isoformat(timespec="milliseconds").replace("+00:00", "Z"),
                      "fps": round(self._fps, 1), "cajas": cajas})

    def snap(self, lectura: Lectura, cajas: dict[int, Caja], etiqueta: str, hora: str) -> None:
        mensaje = {"tipo": "snap", "id": etiqueta, "hora": hora, "placa": lectura.texto,
                   "confianza": round(lectura.confianza, 3), "votos": lectura.votos,
                   "foto": self._foto(lectura, cajas), "recortes": []}
        for recorte, texto in lectura.recortes:
            h, w = recorte.shape[:2]
            img = recorte if w <= ANCHO_MAX_RECORTE else cv2.resize(
                recorte, (ANCHO_MAX_RECORTE, int(h * ANCHO_MAX_RECORTE / w)), interpolation=cv2.INTER_AREA)
            mensaje["recortes"].append({"imagen": _jpeg(img, 90), "texto": texto, "ancho": w})
        with self._lock:
            self._snaps.appendleft(mensaje)
        self._enviar(mensaje)

    def zona_pedida(self) -> Zona | None:
        """Zona que pidió un cliente y aún no se aplica (el pipeline la consulta en cada fotograma)."""
        with self._lock:
            zona, self._zona_pedida = self._zona_pedida, None
        return zona

    def zona_aplicada(self, zona: Zona) -> None:
        self.zona = zona
        self._enviar({"tipo": "zona", "zona": list(zona)})

    # --- Servidor ---

    def _enviar(self, mensaje: dict) -> None:
        if not self._hilo.is_alive() or self._loop.is_closed():
            return
        texto = json.dumps(mensaje, ensure_ascii=False)
        self._loop.call_soon_threadsafe(lambda: broadcast(self._clientes, texto))

    def _foto(self, lectura: Lectura, cajas: dict[int, Caja]) -> str | None:
        if lectura.foto is None:
            return None
        img = lectura.foto.imagen
        esc = ANCHO_FOTO / img.shape[1]
        foto = cv2.resize(img, None, fx=esc, fy=esc, interpolation=cv2.INTER_AREA)
        zx1, zy1, zx2, zy2 = zona_en_px(self.zona, foto.shape[1], foto.shape[0])
        cv2.rectangle(foto, (zx1, zy1), (zx2 - 1, zy2 - 1), (0, 0, 255), 2)
        x1, y1, x2, y2 = (int(v * esc) for v in cajas[lectura.foto.idx])
        cv2.rectangle(foto, (x1, y1), (x2, y2), (0, 220, 0), 2)
        return _jpeg(foto)

    async def _servir(self) -> None:
        self._parar = asyncio.Event()
        async with serve(self._atender, "0.0.0.0", self.cfg.panel_puerto, max_size=2**16):
            log.info("Panel web en ws://0.0.0.0:%d", self.cfg.panel_puerto)
            await self._parar.wait()

    async def _atender(self, ws: ServerConnection) -> None:
        ancho, alto = self._tamano
        with self._lock:
            snaps = list(self._snaps)
        await ws.send(json.dumps({"tipo": "hola", "portico": self.cfg.portico_id, "disparo": self.cfg.disparo,
                                  "sentido": self.cfg.sentido, "zona": list(self.zona),
                                  "ancho": ancho, "alto": alto, "snaps": snaps}, ensure_ascii=False))
        self._clientes.add(ws)
        log.info("Panel: cliente %s conectado (%d)", ws.remote_address[0], len(self._clientes))
        try:
            async for crudo in ws:
                error = self._recibir(crudo)
                if error:
                    await ws.send(json.dumps({"tipo": "error", "mensaje": error}, ensure_ascii=False))
        finally:
            self._clientes.discard(ws)

    def _recibir(self, crudo: str | bytes) -> str | None:
        try:
            msg = json.loads(crudo)
        except ValueError:
            return "Mensaje no es JSON"
        if not isinstance(msg, dict) or msg.get("tipo") != "zona":
            return "Mensaje desconocido"
        if self.cfg.panel_token and not hmac.compare_digest(str(msg.get("token", "")), self.cfg.panel_token):
            return "Token inválido"
        try:
            zona = leer_zona(",".join(str(float(v)) for v in msg.get("zona", [])))
        except (RuntimeError, TypeError, ValueError) as e:
            return str(e)
        if zona[2] - zona[0] < 0.03 or zona[3] - zona[1] < 0.03:
            return "La zona es demasiado pequeña"
        with self._lock:
            self._zona_pedida = zona
        return None
