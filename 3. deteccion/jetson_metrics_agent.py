"""
Agente de métricas para Jetson Nano.
Expone /metrics (JSON) vía HTTP en el puerto 5500.
Ejecutar antes del detector: python3 jetson_metrics_agent.py
"""
import json
import time
import subprocess
import os
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer

PORT = 5500
_cache = {}
_lock  = threading.Lock()


def _read_file(path: str, default="") -> str:
    try:
        with open(path) as f:
            return f.read().strip()
    except Exception:
        return default


def _tegrastats() -> dict:
    """Parsea una línea de tegrastats para obtener CPU, RAM y temperatura."""
    try:
        line = subprocess.check_output(
            ["tegrastats", "--interval", "200"],
            timeout=1, stderr=subprocess.DEVNULL
        ).decode()
        # RAM: RAM 1234/3964MB
        ram_used = ram_total = 0
        if "RAM" in line:
            seg = [t for t in line.split() if t.startswith("RAM")][0] if [t for t in line.split() if t.startswith("RAM")] else ""
            if not seg and "RAM" in line:
                idx = line.index("RAM")
                seg = line[idx:idx+30].split()[1]
            else:
                idx = line.index("RAM")
                seg = line[idx:].split()[1]
            used, total = seg.split("/")
            ram_used  = int(used)
            ram_total = int(total.replace("MB", ""))

        # CPU: CPU [43%@1479,off,off,35%@1479]
        cpu_pcts = []
        if "CPU [" in line:
            cpu_str = line.split("CPU [")[1].split("]")[0]
            for core in cpu_str.split(","):
                if "@" in core and "off" not in core:
                    pct = int(core.split("%")[0])
                    cpu_pcts.append(pct)

        # Temperatura: PMIC@100C CPU@52C
        temps = {}
        for tok in line.split():
            if "@" in tok and tok[0].isalpha():
                name, val = tok.split("@")
                temps[name] = val.replace("C", "")

        return {
            "ram_used_mb":   ram_used,
            "ram_total_mb":  ram_total,
            "ram_pct":       round(ram_used / ram_total * 100, 1) if ram_total else 0,
            "cpu_cores_pct": cpu_pcts,
            "cpu_avg_pct":   round(sum(cpu_pcts) / len(cpu_pcts), 1) if cpu_pcts else 0,
            "temps":         temps,
        }
    except Exception:
        return {
            "ram_used_mb": 0, "ram_total_mb": 0, "ram_pct": 0,
            "cpu_cores_pct": [], "cpu_avg_pct": 0, "temps": {},
        }


def _gpu_load() -> int:
    """Carga GPU desde sysfs (Jetson)."""
    val = _read_file("/sys/devices/gpu.0/load")
    if val:
        try:
            return round(int(val) / 10)  # el kernel lo reporta en 0-1000
        except Exception:
            pass
    # Alternativa: /sys/class/devfreq/57000000.gpu/load_table
    val2 = _read_file("/sys/class/devfreq/57000000.gpu/load_table", "0")
    try:
        return int(val2.split()[-1])
    except Exception:
        return -1


def _process_alive(name: str) -> bool:
    try:
        out = subprocess.check_output(["pgrep", "-f", name], stderr=subprocess.DEVNULL)
        return bool(out.strip())
    except Exception:
        return False


def _uptime_seconds() -> int:
    val = _read_file("/proc/uptime")
    try:
        return int(float(val.split()[0]))
    except Exception:
        return 0


def _disk_usage(path="/") -> dict:
    try:
        st = os.statvfs(path)
        total = st.f_blocks * st.f_frsize
        free  = st.f_bfree  * st.f_frsize
        used  = total - free
        return {
            "total_gb": round(total / 1e9, 1),
            "used_gb":  round(used  / 1e9, 1),
            "free_gb":  round(free  / 1e9, 1),
            "pct":      round(used / total * 100, 1) if total else 0,
        }
    except Exception:
        return {"total_gb": 0, "used_gb": 0, "free_gb": 0, "pct": 0}


def collect() -> dict:
    ts  = _tegrastats()
    gpu = _gpu_load()
    det = _process_alive("jetson_detector")
    disk = _disk_usage()
    up   = _uptime_seconds()

    # Temperatura CPU y GPU separadas
    cpu_temp = float(ts["temps"].get("CPU", ts["temps"].get("cpu", -1)))
    gpu_temp = float(ts["temps"].get("GPU", ts["temps"].get("gpu", -1)))

    return {
        "timestamp":     time.time(),
        "uptime_s":      up,
        "detector_running": det,

        "cpu": {
            "avg_pct":    ts["cpu_avg_pct"],
            "cores_pct":  ts["cpu_cores_pct"],
            "temp_c":     cpu_temp,
        },
        "gpu": {
            "load_pct":   gpu,
            "temp_c":     gpu_temp,
        },
        "ram": {
            "used_mb":    ts["ram_used_mb"],
            "total_mb":   ts["ram_total_mb"],
            "pct":        ts["ram_pct"],
        },
        "disk": disk,
    }


def _update_loop():
    while True:
        try:
            data = collect()
            with _lock:
                _cache.update(data)
        except Exception:
            pass
        time.sleep(3)


class MetricsHandler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass  # silenciar logs HTTP

    def do_GET(self):
        if self.path not in ("/metrics", "/"):
            self.send_response(404)
            self.end_headers()
            return
        with _lock:
            payload = dict(_cache)
        body = json.dumps(payload).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    # Recolección inicial bloqueante para no responder vacío
    with _lock:
        _cache.update(collect())

    t = threading.Thread(target=_update_loop, daemon=True)
    t.start()

    print(f"[metrics-agent] escuchando en :{PORT}/metrics")
    HTTPServer(("0.0.0.0", PORT), MetricsHandler).serve_forever()
