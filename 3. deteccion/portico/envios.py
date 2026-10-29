"""Buffer offline de eventos hacia el backend (RN-38).

Cada evento se escribe primero en disco (SALIDA_DIR/envios/pendientes) y un solo hilo
los envía en orden de llegada. Si el backend no responde (Render dormido, sin
internet, error 5xx) el evento se queda y se reintenta con espera creciente, también
después de reiniciar el detector. Reenviar es seguro: el backend no procesa dos veces
el mismo transitoId (RN-03) y el evento conserva su hora de captura (RN-05).

Un 4xx no se arregla reintentando (evento inválido, clave del pórtico errada): ese
evento pasa a envios/rechazados para revisarlo a mano y la cola sigue.
"""

import json
import logging
import os
import threading
import time
from pathlib import Path

import requests

log = logging.getLogger("portico.envios")

ESPERA_MIN_SEG, ESPERA_MAX_SEG = 5, 60


class ColaEnvios(threading.Thread):
    def __init__(self, salida_dir: Path, portico_key: str, timeout_seg: float = 60) -> None:
        super().__init__(name="envios", daemon=True)
        self.pendientes = salida_dir / "envios" / "pendientes"
        self.rechazados = salida_dir / "envios" / "rechazados"
        self.pendientes.mkdir(parents=True, exist_ok=True)
        self.rechazados.mkdir(parents=True, exist_ok=True)
        # Render gratis tarda hasta ~1 min en despertar
        self.timeout_seg = timeout_seg
        self.headers = {"X-Portico-Key": portico_key} if portico_key else {}
        self._hay_nuevos = threading.Event()
        self._detener = threading.Event()
        previos = len(list(self.pendientes.glob("*.json")))
        if previos:
            log.warning("%d eventos sin enviar de una ejecución anterior: se reenvían", previos)

    def encolar(self, url: str, evento: dict, etiqueta: str) -> None:
        """Guarda el evento en disco (escritura atómica) y despierta al hilo de envío."""
        nombre = f"{time.time_ns()}_{evento['transitoId']}.json"
        temporal = self.pendientes / f"{nombre}.tmp"
        temporal.write_text(json.dumps({"url": url, "etiqueta": etiqueta, "evento": evento},
                                       ensure_ascii=False), encoding="utf-8")
        os.replace(temporal, self.pendientes / nombre)
        self._hay_nuevos.set()

    def detener(self) -> None:
        self._detener.set()
        self._hay_nuevos.set()

    def run(self) -> None:
        espera = 0.0
        while not self._detener.is_set():
            archivos = sorted(self.pendientes.glob("*.json"))
            if not archivos:
                self._hay_nuevos.wait(30)
                self._hay_nuevos.clear()
                continue
            if self._enviar(archivos[0]):
                espera = 0.0
                continue
            # El primero no salió: se reintenta en orden, sin saltarlo (RN-38)
            espera = min(ESPERA_MAX_SEG, max(ESPERA_MIN_SEG, espera * 2))
            log.warning("Backend no disponible: %d eventos en espera, reintento en %.0f s",
                        len(archivos), espera)
            self._detener.wait(espera)

    def _enviar(self, ruta: Path) -> bool:
        """True si el evento salió de la cola (aceptado o rechazado); False para reintentar."""
        try:
            datos = json.loads(ruta.read_text(encoding="utf-8"))
            url, etiqueta, evento = datos["url"], datos["etiqueta"], datos["evento"]
        except (OSError, ValueError, KeyError) as e:
            log.error("Evento ilegible %s (%s): pasa a rechazados", ruta.name, e)
            os.replace(ruta, self.rechazados / ruta.name)
            return True
        try:
            r = requests.post(url, json=evento, headers=self.headers, timeout=self.timeout_seg)
        except requests.RequestException as e:
            log.warning("Sin respuesta del backend para %s: %s", etiqueta, e)
            return False
        if r.status_code in (200, 201):
            try:
                resp = r.json()
            except ValueError:
                resp = {}
            log.info("Backend OK %s: placa %s, %s, origen %s", etiqueta, resp.get("placa"),
                     resp.get("estado"), resp.get("origenDeteccion"))
            ruta.unlink(missing_ok=True)
            return True
        if r.status_code in (408, 425, 429) or r.status_code >= 500:
            log.warning("Backend respondió %s para %s: se reintenta", r.status_code, etiqueta)
            return False
        log.error("Backend rechazó %s (%s): %s. Pasa a %s", etiqueta, r.status_code,
                  r.text[:200], self.rechazados)
        os.replace(ruta, self.rechazados / ruta.name)
        return True
