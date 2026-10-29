"""Lector de la antena RFID UHF (Yanzeo, TCP) y envío de cada TAG al backend.

Corre como hilo dentro del detector (si RFID_IP está definido) o solo, para probar
la antena desde cualquier PC con cable directo a ella:

    python -m portico.rfid                      # usa RFID_IP / RFID_PUERTO del .env
    python -m portico.rfid --ip 192.168.1.26 --crudo

Un EPC que reaparece tras RFID_COOLDOWN_SEG sin verse es un tránsito para
POST /api/transitos/rfid con su propio transitoId (RN-03) y la hora de lectura en
UTC (RN-05). La placa tiene prioridad (RN-06): el TAG se retiene RFID_ESPERA_PLACA_SEG
antes de enviarlo; si en ese lapso la cámara leyó la placa del mismo vehículo, el
backend lo une a ese tránsito (camara+rfid) y no cobra de nuevo; si no, cobra por el TAG.

Trama Yanzeo: CC FF FF 20 05 LEN 00 30 00 | EPC (12 bytes) | ...
"""

import argparse
import json
import logging
import os
import socket
import threading
import time
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

import requests
from dotenv import load_dotenv

log = logging.getLogger("portico.rfid")

CABECERA = b"\xCC\xFF\xFF"
LARGO_MINIMO = 21          # cabecera (9 bytes) + EPC de 96 bits (12 bytes)
INICIO_EPC, FIN_EPC = 9, 21


def extraer_epcs(buffer: bytearray) -> list[str]:
    """Saca del buffer los EPC de las tramas completas y deja el resto para la próxima lectura."""
    epcs = []
    while True:
        inicio = buffer.find(CABECERA)
        if inicio < 0:
            del buffer[:max(0, len(buffer) - len(CABECERA) + 1)]   # basura sin cabecera
            return epcs
        del buffer[:inicio]
        if len(buffer) < LARGO_MINIMO:
            return epcs
        epcs.append(buffer[INICIO_EPC:FIN_EPC].hex().upper())
        siguiente = buffer.find(CABECERA, len(CABECERA))
        del buffer[:siguiente if siguiente > 0 else LARGO_MINIMO]


@dataclass(frozen=True)
class ConfigRfid:
    ip: str
    puerto: int
    portico_id: str
    backend_url: str        # .../api/transitos; el TAG va a .../api/transitos/rfid
    portico_key: str
    simulacion: bool
    salida_dir: Path
    cooldown_seg: float
    espera_placa_seg: float  # cuánto se retiene el TAG esperando que la cámara lea la placa

    @staticmethod
    def desde_env(ip: str | None = None) -> "ConfigRfid":
        raiz = Path(__file__).resolve().parent.parent
        load_dotenv(raiz / ".env")
        sim = os.getenv("MODO_SIMULACION", "0").strip().lower() in ("1", "true", "si", "sí", "yes")
        return ConfigRfid(
            ip=ip or os.getenv("RFID_IP", ""),
            puerto=int(os.getenv("RFID_PUERTO", "49152")),
            portico_id=os.getenv("PORTICO_ID", ""),
            backend_url=os.getenv("BACKEND_URL", ""),
            portico_key=os.getenv("PORTICO_KEY", ""),
            simulacion=sim,
            salida_dir=Path(os.getenv("SALIDA_DIR", str(raiz / "salida"))),
            cooldown_seg=float(os.getenv("RFID_COOLDOWN_SEG", "30")),
            espera_placa_seg=float(os.getenv("RFID_ESPERA_PLACA_SEG", "40")),
        )


class LectorRfid(threading.Thread):
    def __init__(self, cfg: ConfigRfid, crudo: bool = False) -> None:
        super().__init__(name="rfid", daemon=True)
        if not cfg.ip or not cfg.portico_id:
            raise RuntimeError("Faltan RFID_IP o PORTICO_ID (ver .env.example)")
        if not cfg.simulacion and not cfg.backend_url:
            raise RuntimeError("Falta BACKEND_URL (o usa MODO_SIMULACION=1)")
        self.cfg = cfg
        self.crudo = crudo
        self._ultimo: dict[str, float] = {}
        self._detener = threading.Event()

    def detener(self) -> None:
        self._detener.set()

    def run(self) -> None:
        while not self._detener.is_set():
            try:
                with socket.create_connection((self.cfg.ip, self.cfg.puerto), timeout=10) as sock:
                    sock.settimeout(1.0)   # para poder detener el hilo
                    log.info("Antena conectada en %s:%d", self.cfg.ip, self.cfg.puerto)
                    buffer = bytearray()
                    while not self._detener.is_set():
                        try:
                            datos = sock.recv(1024)
                        except socket.timeout:
                            continue
                        if not datos:
                            log.warning("La antena cerró la conexión")
                            break
                        if self.crudo:
                            log.info("Trama: %s", datos.hex(" ").upper())
                        buffer.extend(datos)
                        for epc in extraer_epcs(buffer):
                            self._leido(epc)
            except OSError as e:
                log.warning("Sin conexión con la antena %s:%d (%s). Reintento en 5 s",
                            self.cfg.ip, self.cfg.puerto, e)
                self._detener.wait(5)

    def _leido(self, epc: str) -> None:
        # La antena repite el TAG ~1 vez por segundo mientras está cerca: es un tránsito nuevo
        # solo si llevaba RFID_COOLDOWN_SEG sin verse (un vehículo detenido no se cobra de nuevo)
        ahora = time.monotonic()
        visto_antes = self._ultimo.get(epc, -1e9)
        self._ultimo[epc] = ahora
        if ahora - visto_antes < self.cfg.cooldown_seg:
            return
        evento = {
            "transitoId": str(uuid.uuid4()),
            "rfidTag": epc,
            "porticoId": self.cfg.portico_id,
            "timestamp": datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z"),
            "categoriaVehicular": None,
        }
        log.info("[TAG] %s id=%s: espera %.0f s a la placa", epc, evento["transitoId"], self.cfg.espera_placa_seg)
        temporizador = threading.Timer(self.cfg.espera_placa_seg, self._despachar, args=(evento,))
        temporizador.daemon = True
        temporizador.start()

    def _despachar(self, evento: dict) -> None:
        if self.cfg.simulacion:
            self.cfg.salida_dir.mkdir(parents=True, exist_ok=True)
            with open(self.cfg.salida_dir / "eventos_rfid.jsonl", "a", encoding="utf-8") as fh:
                fh.write(json.dumps(evento) + "\n")
            return
        self._post(evento)

    def _post(self, evento: dict) -> None:
        # Pendiente RN-38: si falla, el evento debe ir a un buffer local y reenviarse
        url = self.cfg.backend_url.rstrip("/") + "/rfid"
        headers = {"X-Portico-Key": self.cfg.portico_key} if self.cfg.portico_key else {}
        try:
            r = requests.post(url, json=evento, headers=headers, timeout=10)
            if r.status_code in (200, 201):
                datos = r.json()
                log.info("Backend OK TAG %s → placa %s (%s, origen %s)", evento["rfidTag"],
                         datos.get("placa"), datos.get("estado"), datos.get("origenDeteccion"))
            else:
                log.error("Backend respondió %s para el TAG %s: %s", r.status_code, evento["rfidTag"], r.text[:200])
        except requests.RequestException as e:
            log.error("Error de conexión con el backend para el TAG %s: %s", evento["rfidTag"], e)


def main() -> None:
    parser = argparse.ArgumentParser(description="Lee la antena RFID y manda cada TAG al backend")
    parser.add_argument("--ip", help="IP de la antena (por defecto RFID_IP)")
    parser.add_argument("--crudo", action="store_true", help="Mostrar cada trama en hexadecimal")
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s: %(message)s")
    lector = LectorRfid(ConfigRfid.desde_env(args.ip), crudo=args.crudo)
    lector.start()
    try:
        while lector.is_alive():
            lector.join(1)
    except KeyboardInterrupt:
        lector.detener()


if __name__ == "__main__":
    main()
