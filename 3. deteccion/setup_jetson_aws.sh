#!/bin/bash
# =============================================================================
# setup_jetson_aws.sh
# Configura todo lo necesario en la Jetson para conectarse a AWS IoT Core
# 
# USO:
#   1. Copia este archivo a la Jetson
#   2. Copia también los certificados de AWS IoT Core (ver pasos abajo)
#   3. Ejecuta:  bash setup_jetson_aws.sh
# =============================================================================

set -e  # Detener si algún comando falla

# ── Colores para output ────────────────────────────────────────────────────────
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

log()  { echo -e "${GREEN}[✓]${NC} $1"; }
warn() { echo -e "${YELLOW}[!]${NC} $1"; }
err()  { echo -e "${RED}[✗]${NC} $1"; exit 1; }

echo ""
echo "=============================================="
echo "  FreeFlow — Setup Jetson + AWS IoT Core"
echo "=============================================="
echo ""

# ── PASO 1: Verificar que los certificados existen en la carpeta actual ────────
log "Verificando certificados..."

CERT_DIR="/home/labiot/certs"
REQUIRED_FILES=("rootCA.pem" "jetson.pem.crt" "jetson.pem.key")

for f in "${REQUIRED_FILES[@]}"; do
    if [[ ! -f "./$f" ]]; then
        err "Falta el archivo: $f  — Descárgalo de AWS IoT Core primero."
    fi
done
log "Certificados encontrados."

# ── PASO 2: Crear carpeta de certificados y copiarlos ─────────────────────────
log "Creando carpeta $CERT_DIR y copiando certificados..."
mkdir -p "$CERT_DIR"
cp ./rootCA.pem    "$CERT_DIR/rootCA.pem"
cp ./jetson.pem.crt "$CERT_DIR/device.pem.crt"
cp ./jetson.pem.key "$CERT_DIR/private.pem.key"
chmod 600 "$CERT_DIR"/*.pem "$CERT_DIR"/*.crt "$CERT_DIR"/*.key
log "Certificados copiados a $CERT_DIR"

# ── PASO 3: Instalar dependencias Python ──────────────────────────────────────
log "Instalando/verificando dependencias Python..."
pip3 install --quiet paho-mqtt

# Verificar otras dependencias
python3 -c "import cv2" 2>/dev/null       || warn "OpenCV no instalado — instala con: pip3 install opencv-python"
python3 -c "import ultralytics" 2>/dev/null || warn "Ultralytics no instalado — instala con: pip3 install ultralytics"
python3 -c "import fast_plate_ocr" 2>/dev/null || warn "fast_plate_ocr no instalado — instala con: pip3 install fast-plate-ocr"
log "paho-mqtt instalado."

# ── PASO 4: Crear archivo de variables de entorno ─────────────────────────────
log "Creando archivo de configuración /home/labiot/freeflow.env ..."

ENV_FILE="/home/labiot/freeflow.env"

# Pedir el endpoint de AWS IoT Core al usuario
echo ""
warn "Necesito tu endpoint de AWS IoT Core."
warn "Lo encuentras en: AWS Console → IoT Core → Settings → Device data endpoint"
echo -n "  Pega el endpoint aquí (ej: a1b2c3.iot.us-east-1.amazonaws.com): "
read -r AWS_ENDPOINT

if [[ -z "$AWS_ENDPOINT" ]]; then
    err "El endpoint no puede estar vacío."
fi

cat > "$ENV_FILE" << EOF
# FreeFlow - Variables de entorno para Jetson
# Generado automáticamente por setup_jetson_aws.sh

# AWS IoT Core
export MQTT_HOST="$AWS_ENDPOINT"
export MQTT_PORT="8883"
export MQTT_CLIENT_ID="jetson-camara"
export MQTT_CA_CERT="$CERT_DIR/rootCA.pem"
export MQTT_CERT_FILE="$CERT_DIR/device.pem.crt"
export MQTT_KEY_FILE="$CERT_DIR/private.pem.key"

# Identificador de este pórtico
export PORTICO_ID="portico-norte-1"

# Ruta al modelo YOLO (cambia si es diferente)
export MODEL_PATH="/home/labiot/felipe/yolo-alpr/entrenamiento1280x1280/runs/detect/train6/weights/best.pt"

# URL del stream de la cámara RTSP (cambia si es diferente)
export VIDEO_PATH="rtsp://admin:Reolink2025@172.16.34.53/h264Preview_01_main"
EOF

log "Archivo $ENV_FILE creado."

# ── PASO 5: Crear script de inicio rápido ────────────────────────────────────
log "Creando script de inicio: /home/labiot/start_detector.sh ..."

cat > /home/labiot/start_detector.sh << 'EOF'
#!/bin/bash
# Carga variables de entorno y lanza el detector
source /home/labiot/freeflow.env
echo "[INFO] Conectando a AWS IoT Core: $MQTT_HOST"
echo "[INFO] Pórtico: $PORTICO_ID"
cd /home/labiot/felipe/yolo-alpr/
python3 jetson_detector.py
EOF

chmod +x /home/labiot/start_detector.sh
log "Script de inicio creado."

# ── PASO 6: Prueba de conexión MQTT ──────────────────────────────────────────
log "Probando conexión a AWS IoT Core..."
source "$ENV_FILE"

python3 - << PYEOF
import ssl, sys
import paho.mqtt.client as mqtt

connected = False

def on_connect(client, userdata, flags, rc):
    global connected
    if rc == 0:
        print("\033[0;32m[✓] Conexión a AWS IoT Core exitosa!\033[0m")
        connected = True
    else:
        print(f"\033[0;31m[✗] Error de conexión: rc={rc}\033[0m")
    client.disconnect()

import os
client = mqtt.Client(client_id="jetson-test", protocol=mqtt.MQTTv311)
client.tls_set(
    ca_certs=os.environ["MQTT_CA_CERT"],
    certfile=os.environ["MQTT_CERT_FILE"],
    keyfile=os.environ["MQTT_KEY_FILE"],
    tls_version=ssl.PROTOCOL_TLS_CLIENT,
)
client.on_connect = on_connect
try:
    client.connect(os.environ["MQTT_HOST"], int(os.environ["MQTT_PORT"]), keepalive=10)
    client.loop_start()
    import time; time.sleep(5)
    client.loop_stop()
    if not connected:
        print("\033[1;33m[!] Timeout: no se pudo conectar en 5s\033[0m")
        sys.exit(1)
except Exception as e:
    print(f"\033[0;31m[✗] Error: {e}\033[0m")
    sys.exit(1)
PYEOF

echo ""
echo "=============================================="
echo "  Setup completado!"
echo ""
echo "  Para iniciar el detector:"
echo "    bash /home/labiot/start_detector.sh"
echo ""
echo "  Para configurar inicio automático (systemd):"
echo "    sudo bash setup_jetson_service.sh"
echo "=============================================="
