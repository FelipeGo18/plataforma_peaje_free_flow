"""
antena_rfid_aws.py
──────────────────
Lee tags RFID de la antena Yazneo por TCP/IP y los publica
directamente a AWS IoT Core via MQTT (TLS x.509).

Arquitectura:
  Socket TCP → Antena RFID (192.168.1.26:49152)
       ↓  EPC extraído
  MQTT TLS  → AWS IoT Core  (topic: freeflow/rfid)

Uso:
    python antena_rfid_aws.py
    # O con variables de entorno para sobreescribir valores:
    set RFID_IP=192.168.1.26 && python antena_rfid_aws.py
"""

import os
import ssl
import sys
import json
import time
import socket
import threading
import uuid
import paho.mqtt.client as mqtt

# ── Configuración Antena RFID ─────────────────────────────────────────────────
RFID_IP         = os.getenv("RFID_IP",   "192.168.1.26")
RFID_PORT       = int(os.getenv("RFID_PORT", "49152"))
PORTICO_ID      = os.getenv("PORTICO_ID", "portico-norte-1")
COOLDOWN_SEG    = int(os.getenv("COOLDOWN_SEG", "30"))   # segundos entre reportes del mismo EPC

# ── AWS IoT Core MQTT ─────────────────────────────────────────────────────────
MQTT_HOST       = os.getenv("MQTT_HOST",      "a3r3zq6tdidsil-ats.iot.us-east-2.amazonaws.com")
MQTT_PORT       = int(os.getenv("MQTT_PORT",  "8883"))
MQTT_TOPIC      = "freeflow/rfid"
MQTT_CLIENT_ID  = os.getenv("MQTT_CLIENT_ID", f"antena-rfid-{uuid.uuid4().hex[:6]}")

# Rutas a los certificados de la antena (en tu PC Windows)
_BASE_CERTS = os.path.join(os.path.dirname(__file__), "certificados_antena")
MQTT_CA_CERT    = os.getenv("MQTT_CA_CERT",   os.path.join(_BASE_CERTS, "AmazonRootCA1.pem"))
MQTT_CERT_FILE  = os.getenv("MQTT_CERT_FILE", os.path.join(_BASE_CERTS,
    "e8f765eedd6df823f93d8534b89be7cbf90a50915b4731deaf69466f7e1f4ec6-certificate.pem.crt"))
MQTT_KEY_FILE   = os.getenv("MQTT_KEY_FILE",  os.path.join(_BASE_CERTS,
    "e8f765eedd6df823f93d8534b89be7cbf90a50915b4731deaf69466f7e1f4ec6-private.pem.key"))
# ──────────────────────────────────────────────────────────────────────────────

# Estado de cooldown por EPC
_ultimo_envio: dict[str, float] = {}
_lock = threading.Lock()


# ── Cliente MQTT ──────────────────────────────────────────────────────────────
def _crear_mqtt_client() -> mqtt.Client:
    """Crea y conecta el cliente MQTT con TLS a AWS IoT Core."""
    # Verificar que los certificados existen antes de intentar conectar
    for nombre, ruta in [("CA Cert", MQTT_CA_CERT), ("Client Cert", MQTT_CERT_FILE), ("Private Key", MQTT_KEY_FILE)]:
        if not os.path.isfile(ruta):
            print(f"[ERROR] {nombre} no encontrado: {ruta}")
            sys.exit(1)

    client = mqtt.Client(client_id=MQTT_CLIENT_ID, protocol=mqtt.MQTTv311)
    client.tls_set(
        ca_certs=MQTT_CA_CERT,
        certfile=MQTT_CERT_FILE,
        keyfile=MQTT_KEY_FILE,
        tls_version=ssl.PROTOCOL_TLS_CLIENT,
    )
    client.on_connect    = lambda c, u, f, rc: print(f"[MQTT] {'Conectado a AWS IoT Core ✓' if rc == 0 else f'Error rc={rc}'}")
    client.on_disconnect = lambda c, u, rc:    print(f"[MQTT] Desconectado (rc={rc}) — reconectando...")
    client.connect_async(MQTT_HOST, MQTT_PORT, keepalive=60)
    client.loop_start()
    return client


def publicar_epc(mqtt_client: mqtt.Client, epc: str):
    """Publica un EPC RFID a AWS IoT Core respetando el cooldown."""
    ahora = time.time()
    with _lock:
        ultimo = _ultimo_envio.get(epc, 0)
        if ahora - ultimo < COOLDOWN_SEG:
            restante = COOLDOWN_SEG - (ahora - ultimo)
            print(f"[RFID] EPC {epc} en cooldown ({restante:.0f}s restantes), ignorado.")
            return
        _ultimo_envio[epc] = ahora

    payload = json.dumps({
        "epc":       epc,
        "porticoId": PORTICO_ID,
        "timestamp": ahora,
    })

    try:
        result = mqtt_client.publish(MQTT_TOPIC, payload, qos=1)
        if result.rc == mqtt.MQTT_ERR_SUCCESS:
            print(f"[ENVÍO] EPC {epc} → AWS IoT Core ✓  (topic: {MQTT_TOPIC})")
        else:
            print(f"[ERROR] MQTT rc={result.rc} — EPC {epc} NO enviado")
    except Exception as e:
        print(f"[ERROR] MQTT excepción: {e}")


# ── Parser de trama Yazneo ────────────────────────────────────────────────────
def extraer_epc(raw: bytes) -> str | None:
    """
    Formato Yazneo: CC FF FF 20 05 LEN 00 30 00 | EPC (12 bytes) | ...
    El EPC ocupa los bytes 9 a 20 (12 bytes = 96 bits).
    Devuelve el EPC en hexadecimal mayúscula o None si la trama es inválida.
    """
    if len(raw) >= 21:
        return raw[9:21].hex().upper()
    return None


# ── Loop principal de lectura TCP ─────────────────────────────────────────────
def escuchar_antena(mqtt_client: mqtt.Client):
    """Mantiene la conexión TCP a la antena RFID e itera sobre las lecturas."""
    buffer = bytearray()

    while True:
        print(f"[RFID] Conectando a antena {RFID_IP}:{RFID_PORT}...")
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
                sock.settimeout(10.0)
                sock.connect((RFID_IP, RFID_PORT))
                sock.settimeout(None)   # blocking una vez conectado
                print(f"[RFID] ✓ Antena conectada en {RFID_IP}:{RFID_PORT}")
                buffer.clear()

                while True:
                    chunk = sock.recv(1024)
                    if not chunk:
                        print("[RFID] La antena cerró la conexión.")
                        break

                    buffer.extend(chunk)

                    # Procesar todos los frames completos que haya en el buffer
                    while len(buffer) >= 21:
                        epc = extraer_epc(bytes(buffer[:21]))
                        if epc:
                            print(f"[RFID] Tag leído: {epc}")
                            publicar_epc(mqtt_client, epc)
                        buffer = buffer[21:]   # avanzar el buffer

        except (socket.timeout, ConnectionRefusedError, OSError) as e:
            print(f"[RFID] Error de conexión: {e}  — reintentando en 5s...")
            time.sleep(5)
        except Exception as e:
            print(f"[RFID] Error inesperado: {e}  — reintentando en 5s...")
            time.sleep(5)


# ── Punto de entrada ──────────────────────────────────────────────────────────
if __name__ == "__main__":
    print("=" * 60)
    print("  FreeFlow -- Antena RFID -> AWS IoT Core")
    print("=" * 60)
    print(f"  Antena RFID : {RFID_IP}:{RFID_PORT}")
    print(f"  Portico     : {PORTICO_ID}")
    print(f"  MQTT Broker : {MQTT_HOST}:{MQTT_PORT}")
    print(f"  Topic       : {MQTT_TOPIC}")
    print(f"  Client ID   : {MQTT_CLIENT_ID}")
    print(f"  CA Cert     : {MQTT_CA_CERT}")
    print("=" * 60)

    mqtt_client = _crear_mqtt_client()
    time.sleep(2)   # dar tiempo a que se establezca la conexión MQTT

    try:
        escuchar_antena(mqtt_client)
    except KeyboardInterrupt:
        print("\n[INFO] Detenido por el usuario.")
    finally:
        mqtt_client.loop_stop()
        mqtt_client.disconnect()
        print("[INFO] Cliente MQTT desconectado. ¡Hasta luego!")
