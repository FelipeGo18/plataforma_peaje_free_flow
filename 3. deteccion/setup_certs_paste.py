"""
setup_certs_paste.py
────────────────────
Ejecuta este script en la Jetson con AnyDesk.
Solo pega el contenido de cada certificado cuando te lo pida.

Uso:
    python3 setup_certs_paste.py
"""

import os
import ssl
import sys

CERT_DIR = "/home/labiot/certs"
ENV_FILE  = "/home/labiot/freeflow.env"

# ── Colores ────────────────────────────────────────────────────────────────────
GRN  = "\033[0;32m"
YLW  = "\033[1;33m"
RED  = "\033[0;31m"
CYN  = "\033[0;36m"
NC   = "\033[0m"

def ok(msg):   print(f"{GRN}[✓]{NC} {msg}")
def warn(msg): print(f"{YLW}[!]{NC} {msg}")
def err(msg):  print(f"{RED}[✗]{NC} {msg}"); sys.exit(1)
def info(msg): print(f"{CYN}[i]{NC} {msg}")

def pegar_certificado(nombre: str, marcador_inicio: str) -> str:
    """
    Pide al usuario que pegue el contenido de un certificado PEM.
    El usuario pega el texto y presiona Ctrl+D (Linux) para terminar.
    """
    print()
    print(f"{CYN}{'─'*60}{NC}")
    print(f"{YLW}  PEGA AHORA el contenido de: {nombre}{NC}")
    print(f"  (Abre el archivo en tu PC con el Bloc de notas, selecciona")
    print(f"   todo con Ctrl+A, copia con Ctrl+C, pega aquí con Ctrl+V)")
    print(f"  Cuando termines de pegar, presiona ENTER y luego Ctrl+D")
    print(f"{CYN}{'─'*60}{NC}")

    lineas = []
    try:
        while True:
            linea = input()
            lineas.append(linea)
    except EOFError:
        pass  # Ctrl+D detectado

    contenido = "\n".join(lineas).strip()

    if marcador_inicio not in contenido:
        err(f"El contenido no parece válido para '{nombre}'. Asegúrate de copiar todo incluyendo '-----BEGIN ...-----'")

    return contenido + "\n"


def main():
    print()
    print(f"{CYN}{'═'*60}{NC}")
    print(f"{CYN}  FreeFlow — Configuración de certificados AWS IoT Core{NC}")
    print(f"{CYN}{'═'*60}{NC}")
    print()
    info(f"Los certificados se guardarán en: {CERT_DIR}")
    info(f"La configuración se guardará en:  {ENV_FILE}")
    print()

    # ── Crear carpeta ──────────────────────────────────────────────────────────
    os.makedirs(CERT_DIR, exist_ok=True)
    ok(f"Carpeta {CERT_DIR} lista.")

    # ── Pedir endpoint de AWS ──────────────────────────────────────────────────
    print()
    info("Primero necesito tu endpoint de AWS IoT Core.")
    info("Lo encuentras en: AWS Console → IoT Core → Settings → Device data endpoint")
    info("Se ve así: a1b2c3d4e5f6g7.iot.us-east-1.amazonaws.com")
    print()
    endpoint = input("  Pega el endpoint aquí: ").strip()
    if not endpoint or "." not in endpoint:
        err("Endpoint inválido.")
    ok(f"Endpoint: {endpoint}")

    # ── Certificado CA (rootCA.pem) ────────────────────────────────────────────
    ca_content = pegar_certificado("Amazon Root CA 1 (rootCA.pem)", "-----BEGIN CERTIFICATE-----")
    ca_path = os.path.join(CERT_DIR, "rootCA.pem")
    with open(ca_path, "w") as f:
        f.write(ca_content)
    os.chmod(ca_path, 0o600)
    ok(f"rootCA.pem guardado → {ca_path}")

    # ── Certificado del dispositivo (jetson.pem.crt) ───────────────────────────
    cert_content = pegar_certificado("Device Certificate (jetson.pem.crt)", "-----BEGIN CERTIFICATE-----")
    cert_path = os.path.join(CERT_DIR, "device.pem.crt")
    with open(cert_path, "w") as f:
        f.write(cert_content)
    os.chmod(cert_path, 0o600)
    ok(f"device.pem.crt guardado → {cert_path}")

    # ── Clave privada (jetson.pem.key) ─────────────────────────────────────────
    key_content = pegar_certificado("Private Key (jetson.pem.key)", "-----BEGIN EC PRIVATE KEY-----" if "EC" in cert_content else "-----BEGIN RSA PRIVATE KEY-----")
    # AWS puede generar RSA o EC — aceptamos ambos
    if "-----BEGIN" not in key_content:
        err("La clave privada no parece válida.")
    key_path = os.path.join(CERT_DIR, "private.pem.key")
    with open(key_path, "w") as f:
        f.write(key_content)
    os.chmod(key_path, 0o600)
    ok(f"private.pem.key guardado → {key_path}")

    # ── Crear freeflow.env ─────────────────────────────────────────────────────
    env_content = f"""# FreeFlow — Variables de entorno para Jetson
# Generado por setup_certs_paste.py

# AWS IoT Core
export MQTT_HOST="{endpoint}"
export MQTT_PORT="8883"
export MQTT_CLIENT_ID="jetson-camara"
export MQTT_CA_CERT="{ca_path}"
export MQTT_CERT_FILE="{cert_path}"
export MQTT_KEY_FILE="{key_path}"

# Pórtico (cámbialo si hay más de uno)
export PORTICO_ID="portico-norte-1"

# Ruta al modelo YOLO
export MODEL_PATH="/home/labiot/felipe/yolo-alpr/entrenamiento1280x1280/runs/detect/train6/weights/best.pt"

# URL del stream RTSP de la cámara
export VIDEO_PATH="rtsp://admin:Reolink2025@172.16.34.53/h264Preview_01_main"
"""
    with open(ENV_FILE, "w") as f:
        f.write(env_content)
    ok(f"Configuración guardada → {ENV_FILE}")

    # ── Crear start_detector.sh ────────────────────────────────────────────────
    start_script = """#!/bin/bash
source /home/labiot/freeflow.env
echo "[INFO] Iniciando detector FreeFlow..."
echo "[INFO] MQTT Host: $MQTT_HOST"
echo "[INFO] Pórtico:   $PORTICO_ID"
cd /home/labiot/felipe/yolo-alpr/
python3 jetson_detector.py
"""
    start_path = "/home/labiot/start_detector.sh"
    with open(start_path, "w") as f:
        f.write(start_script)
    os.chmod(start_path, 0o755)
    ok(f"Script de inicio → {start_path}")

    # ── Probar conexión ────────────────────────────────────────────────────────
    print()
    info("Probando conexión a AWS IoT Core...")

    try:
        import paho.mqtt.client as mqtt

        resultado = {"ok": False}

        def on_connect(client, userdata, flags, rc):
            resultado["ok"] = (rc == 0)
            client.disconnect()

        client = mqtt.Client(client_id="jetson-test-setup", protocol=mqtt.MQTTv311)
        client.tls_set(
            ca_certs=ca_path,
            certfile=cert_path,
            keyfile=key_path,
            tls_version=ssl.PROTOCOL_TLS_CLIENT,
        )
        client.on_connect = on_connect
        client.connect(endpoint, 8883, keepalive=10)
        client.loop_start()

        import time
        time.sleep(5)
        client.loop_stop()

        if resultado["ok"]:
            ok("¡Conexión a AWS IoT Core exitosa! 🎉")
        else:
            warn("Timeout: no se pudo conectar. Verifica el endpoint y los certificados.")

    except ImportError:
        warn("paho-mqtt no instalado. Instalando ahora...")
        os.system("pip3 install paho-mqtt")
        warn("Vuelve a ejecutar el script para probar la conexión.")
    except Exception as e:
        warn(f"Error al conectar: {e}")
        warn("Verifica que el Thing 'freeflow-jetson' tiene la política correcta en AWS.")

    # ── Resumen final ──────────────────────────────────────────────────────────
    print()
    print(f"{CYN}{'═'*60}{NC}")
    print(f"{GRN}  ¡Configuración completada!{NC}")
    print()
    print("  Para iniciar el detector:")
    print(f"    {YLW}bash /home/labiot/start_detector.sh{NC}")
    print(f"{CYN}{'═'*60}{NC}")
    print()


if __name__ == "__main__":
    main()
