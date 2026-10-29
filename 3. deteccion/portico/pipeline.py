"""Pipeline del pórtico: captura -> vehículos en la zona de captura -> fotos -> placa -> evento."""

import argparse
import logging
import queue
import signal
import sys
import threading
import time
from dataclasses import dataclass, replace
from datetime import datetime

from .captura import Captura, Fotograma
from .config import Config, Zona, cargar_config, guardar_zona, zona_a_texto
from .panel import Panel
from .placas import LectorPlacas
from .publicador import Publicador
from .rfid import ConfigRfid, LectorRfid
from .vehiculos import Pista, SeguidorVehiculos

log = logging.getLogger("portico")

# Fotos del paso por la zona que se analizan (repartidas): más no mejora y atrasa la cola
FOTOS_POR_PASO = 16


@dataclass
class Disparo:
    pista: Pista
    hora: datetime    # hora del primer fotograma dentro de la zona (RN-05)


class Pipeline:
    def __init__(self, cfg: Config, ver: bool = False) -> None:
        self.cfg = cfg
        self.captura = Captura(cfg.fuente, cfg.buffer_seg)
        log.info("Cargando modelos...")
        self.vehiculos = SeguidorVehiculos(cfg, self.captura.fps)
        self.lector = LectorPlacas(cfg)
        self.publicador = Publicador(cfg)
        self.visor = None
        if ver:
            from .visor import Visor   # solo con pantalla: el servicio corre sin ventanas
            self.visor = Visor(cfg)
        self.panel = Panel(cfg) if cfg.panel_puerto else None
        # Antena RFID en el mismo pórtico (RFID_IP en .env): mismo backend, pórtico y modo
        rfid = ConfigRfid.desde_env()
        self.rfid = LectorRfid(replace(rfid, portico_id=cfg.portico_id, backend_url=cfg.backend_url,
                                       portico_key=cfg.portico_key, simulacion=cfg.simulacion,
                                       salida_dir=cfg.salida_dir),
                               envios=self.publicador.envios) if rfid.ip else None
        self._lecturas: queue.Queue[tuple[Disparo, list[Fotograma]] | None] = queue.Queue()
        self._ultima_placa: dict[str, float] = {}

    def correr(self, max_seg: float | None = None) -> None:
        trabajador = threading.Thread(target=self._leer_placas, name="placas", daemon=True)
        trabajador.start()
        if self.panel:
            self.panel.iniciar()
        if self.rfid:
            self.rfid.start()
        self.captura.start()
        log.info("Sistema listo (%s, %.0f fps, zona=%s, sentido=%s, simulación=%s)",
                 "archivo" if self.captura.es_archivo else "RTSP", self.captura.fps,
                 zona_a_texto(self.cfg.zona), self.cfg.sentido, self.cfg.simulacion)
        ultimo, inicio = -1, time.monotonic()
        t_medida, n_medida, idx_medida = inicio, 0, 0
        try:
            while True:
                f = self.captura.siguiente(ultimo)
                if f is None:
                    if self.captura.terminado:
                        break
                    continue
                ultimo = f.idx
                n_medida += 1
                if time.monotonic() - t_medida >= 10:
                    # Con RTSP se salta al fotograma más reciente: si el detector es lento, salta más
                    log.info("Detector: %.1f fps, %.0f %% de los fotogramas de la cámara",
                             n_medida / (time.monotonic() - t_medida), 100 * n_medida / max(1, f.idx - idx_medida))
                    t_medida, n_medida, idx_medida = time.monotonic(), 0, f.idx
                for p in self.vehiculos.actualizar(f):
                    log.info("Paso por la zona: vehículo %d (%s), %d fotogramas", p.id, p.categoria, len(p.en_zona))
                    self._encolar(p)
                if self.panel:
                    self.panel.fotograma(f, list(self.vehiculos.pistas.values()))
                    if zona := self.panel.zona_pedida():
                        self._cambiar_zona(zona)
                if self.visor:
                    tecla = self.visor.mostrar(f, list(self.vehiculos.pistas.values()), self.vehiculos.zona)
                    if tecla == "q":
                        break
                    if tecla == "z" and (zona := self.visor.elegir_zona(f, self.vehiculos.zona)):
                        self._cambiar_zona(zona)
                if max_seg and f.idx / self.captura.fps >= max_seg:
                    break
            self._lecturas.put(None)
            trabajador.join()
        finally:
            self.captura.detener()
            if self.visor:
                self.visor.cerrar()
            if self.panel:
                self.panel.cerrar()
            if self.rfid:
                self.rfid.detener()
            self.publicador.detener()
        log.info("Fin (%.0f s de proceso)", time.monotonic() - inicio)

    def _cambiar_zona(self, zona: Zona) -> None:
        self.vehiculos.cambiar_zona(zona)
        if self.panel:
            self.panel.zona_aplicada(zona)
        log.info("Zona nueva %s, guardada en %s", zona_a_texto(zona), guardar_zona(zona))

    def _encolar(self, p: Pista) -> None:
        en_zona = set(p.en_zona)
        fotos = [f for f in self.captura.rango(p.en_zona[0], p.en_zona[-1]) if f.idx in en_zona]
        if not fotos:
            log.warning("Vehículo %d: sus fotos ya no están en el buffer (sube BUFFER_SEG)", p.id)
            return
        hora = fotos[0].hora
        if len(fotos) > FOTOS_POR_PASO:
            paso = len(fotos) / FOTOS_POR_PASO
            fotos = [fotos[int(i * paso)] for i in range(FOTOS_POR_PASO)]
        self._lecturas.put((Disparo(p, hora), fotos))

    def _leer_placas(self) -> None:
        while (item := self._lecturas.get()) is not None:
            d, fotos = item
            try:
                etiqueta = f"{d.hora.strftime('%Y%m%dT%H%M%S')}_vehiculo{d.pista.id}"
                lectura = self.lector.leer(fotos, d.pista.cajas, etiqueta)
            except Exception:
                log.exception("Error leyendo la placa del vehículo %d", d.pista.id)
                continue
            if self.visor:
                self.visor.snap(lectura, d.pista.cajas, d.pista.id)
            if self.panel:
                self.panel.snap(lectura, d.pista.cajas, etiqueta,
                                d.hora.isoformat(timespec="milliseconds").replace("+00:00", "Z"))
            categoria = d.pista.categoria
            if lectura.texto is None:
                log.warning("Vehículo %d sin placa legible (%d fotos, %d lecturas)",
                            d.pista.id, len(fotos), lectura.votos)
                self.publicador.sin_lectura(d.hora, categoria, lectura.evidencia, lectura.votos)
                continue
            ahora = time.monotonic()
            if ahora - self._ultima_placa.get(lectura.texto, -1e9) < self.cfg.cooldown_seg:
                log.info("Placa %s repetida dentro de %.0f s, se ignora", lectura.texto, self.cfg.cooldown_seg)
                continue
            self._ultima_placa[lectura.texto] = ahora
            evento = self.publicador.publicar(d.hora, lectura.texto, lectura.confianza,
                                              categoria, lectura.evidencia)
            log.info("[TRANSITO] %s conf=%.2f votos=%d categoria=%s id=%s",
                     lectura.texto, lectura.confianza, lectura.votos, categoria, evento["transitoId"])


def main() -> None:
    parser = argparse.ArgumentParser(description="Detector del pórtico free-flow")
    parser.add_argument("--fuente", help="Video o URL RTSP (por defecto CAMARA_RTSP_URL)")
    parser.add_argument("--simulacion", action="store_true",
                        help="No llama al backend: guarda los eventos en SALIDA_DIR")
    parser.add_argument("--max-seg", type=float, help="Procesar solo los primeros N segundos")
    parser.add_argument("--ver", action="store_true",
                        help="Abrir ventanas con el video, la zona y cada snap (requiere pantalla); z redibuja la zona")
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s: %(message)s")
    # systemd para el servicio con SIGTERM: salir por SystemExit para que corra el finally
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))
    cfg = cargar_config(args.fuente, True if args.simulacion else None)
    Pipeline(cfg, args.ver).correr(args.max_seg)
