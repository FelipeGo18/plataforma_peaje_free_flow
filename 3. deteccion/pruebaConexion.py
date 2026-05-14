import socket
import requests
import time
from datetime import datetime, timezone

# ── Configuración antena ──────────────────────────────
ANTENNA_IP   = "192.168.1.26"
PORT         = 49152
PORTICO_ID   = "portico-norte-1"   # Cambia según el pórtico

# ── Configuración API ─────────────────────────────────
API_URL = "http://localhost:5087/api/transitos/rfid"

# Cooldown: segundos mínimos entre cobros del mismo tag
COOLDOWN_SEG = 30
_ultimo_cobro: dict[str, float] = {}

# ─────────────────────────────────────────────────────
def extraer_epc(raw: bytes) -> str | None:
    """
    Extrae el EPC del frame raw de la antena Yazneo.
    Formato típico Gen2 UHF:
      Header (4 bytes) | EPC Length (1 byte) | EPC (N bytes) | ...
    Si el frame es distinto, imprime el hex completo para analizarlo.
    """
    hex_str = raw.hex().upper()

    # Frame Yazneo: CC FF FF 20 05 LEN 00 30 00 | EPC (12 bytes) | ...
    # El EPC empieza en el byte 9
    if len(raw) >= 21:
        epc = raw[9:21].hex().upper()
        return epc

    return None

def enviar_al_api(rfid_tag: str):
    payload = {
        "rfidTag":   rfid_tag,
        "porticoId": PORTICO_ID,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    try:
        resp = requests.post(API_URL, json=payload, timeout=5)
        data = resp.json()
        estado = data.get("estado", "?")
        placa  = data.get("placa",  "?")
        monto  = data.get("monto",  0)
        print(f"  → API OK | Placa: {placa} | Estado: {estado} | Monto: ${monto}")
    except Exception as e:
        print(f"  → Error al enviar al API: {e}")

def conectar_antena():
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.settimeout(10)

    try:
        print(f"Conectando a antena Yazneo en {ANTENNA_IP}:{PORT}...")
        sock.connect((ANTENNA_IP, PORT))
        print("¡Conexión establecida! Esperando tags...\n")

        while True:
            data = sock.recv(1024)
            if not data:
                print("La antena cerró la conexión.")
                break

            raw_hex = data.hex().upper()
            print(f"Raw: {raw_hex}")

            epc = extraer_epc(data)
            if epc:
                ahora = time.monotonic()
                ultimo = _ultimo_cobro.get(epc, 0)
                restante = COOLDOWN_SEG - (ahora - ultimo)
                if restante > 0:
                    print(f"  EPC detectado: {epc} — duplicado, ignorando ({restante:.0f}s cooldown)")
                else:
                    print(f"  EPC detectado: {epc}")
                    _ultimo_cobro[epc] = ahora
                    enviar_al_api(epc)
            else:
                print(f"  Frame corto o desconocido ({len(data)} bytes) — revisar formato")

    except KeyboardInterrupt:
        print("\nDetenido por el usuario.")
    except Exception as e:
        print(f"Error: {e}")
    finally:
        sock.close()

if __name__ == "__main__":
    conectar_antena()