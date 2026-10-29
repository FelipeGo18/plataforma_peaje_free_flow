"""Construye el evento de tránsito (contrato-transito) y lo publica."""

import json
import logging
import threading
import uuid
from datetime import datetime

import cv2
import numpy as np
import requests

from .config import Config

log = logging.getLogger("portico.publicador")


def hora_iso(hora: datetime) -> str:
    return hora.isoformat(timespec="milliseconds").replace("+00:00", "Z")


class Publicador:
    def __init__(self, cfg: Config) -> None:
        self.cfg = cfg
        self.dir_evidencia = cfg.salida_dir / "evidencias"
        self.dir_evidencia.mkdir(parents=True, exist_ok=True)

    def publicar(self, hora: datetime, placa: str, confianza: float,
                 categoria: str | None, evidencia: np.ndarray | None) -> dict:
        transito_id = str(uuid.uuid4())
        evento = {
            "transitoId": transito_id,
            "porticoId": self.cfg.portico_id,
            "timestamp": hora_iso(hora),
            "placa": {"texto": placa, "confianza": confianza, "imagenUrl": None},
            "categoriaVehicular": categoria,
            "origenDeteccion": "camara",
        }
        # La evidencia queda en disco; todavía no hay servicio para subirla (imagenUrl)
        if evidencia is not None:
            cv2.imwrite(str(self.dir_evidencia / f"{transito_id}.jpg"), evidencia)
        if self.cfg.simulacion:
            with open(self.cfg.salida_dir / "eventos.jsonl", "a", encoding="utf-8") as fh:
                fh.write(json.dumps(evento, ensure_ascii=False) + "\n")
        else:
            threading.Thread(target=self._post, args=(evento,), daemon=True).start()
        return evento

    def sin_lectura(self, hora: datetime, categoria: str | None,
                    evidencia: np.ndarray | None, votos: int) -> None:
        """Vehículo que cruzó sin placa legible: se guarda para revisión manual."""
        nombre = f"sin_placa_{hora.strftime('%Y%m%dT%H%M%S%f')}"
        if evidencia is not None:
            cv2.imwrite(str(self.dir_evidencia / f"{nombre}.jpg"), evidencia)
        with open(self.cfg.salida_dir / "sin_lectura.jsonl", "a", encoding="utf-8") as fh:
            fh.write(json.dumps({"timestamp": hora_iso(hora), "categoria": categoria,
                                 "lecturasValidas": votos, "evidencia": f"{nombre}.jpg"}) + "\n")

    def _post(self, evento: dict) -> None:
        # Pendiente RN-38: si falla, el evento debe ir a un buffer local y reenviarse
        headers = {"X-Portico-Key": self.cfg.portico_key} if self.cfg.portico_key else {}
        placa = evento["placa"]["texto"]
        try:
            r = requests.post(self.cfg.backend_url, json=evento, headers=headers, timeout=10)
            if r.status_code in (200, 201):
                log.info("Backend OK %s (%s)", placa, r.json().get("estado"))
            else:
                log.error("Backend respondió %s para %s", r.status_code, placa)
        except requests.RequestException as e:
            log.error("Error de conexión con el backend para %s: %s", placa, e)
