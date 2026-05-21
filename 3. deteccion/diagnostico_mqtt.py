import ssl
import sys
import socket
import time
import paho.mqtt.client as mqtt

MQTT_HOST       = "a3r3zq6tdidsil-ats.iot.us-east-2.amazonaws.com"
MQTT_CA_CERT    = "/home/labiot/certs/AmazonRootCA1.pem"
MQTT_CERT_FILE  = "/home/labiot/certs/device.pem.crt"
MQTT_KEY_FILE   = "/home/labiot/certs/private.pem.key"

print("====================================================")
print("  FreeFlow — Diagnóstico de Conexión TLS AWS IoT")
print("====================================================")
print(f"Endpoint:     {MQTT_HOST}")
print(f"CA Cert:      {MQTT_CA_CERT}")
print(f"Client Cert:  {MQTT_CERT_FILE}")
print(f"Private Key:  {MQTT_KEY_FILE}")
print("----------------------------------------------------")

def probar_puerto_8883():
    print("\n[1/2] Probando Puerto Estándar 8883 (MQTT TLS)...")
    try:
        client = mqtt.Client(client_id="jetson-diag-8883", protocol=mqtt.MQTTv311)
        client.tls_set(
            ca_certs=MQTT_CA_CERT,
            certfile=MQTT_CERT_FILE,
            keyfile=MQTT_KEY_FILE,
            tls_version=ssl.PROTOCOL_TLS_CLIENT,
        )
        
        resultado = {"ok": False, "rc": -1}
        def on_connect(c, u, f, rc):
            resultado["ok"] = (rc == 0)
            resultado["rc"] = rc
            c.disconnect()

        client.on_connect = on_connect
        
        # Conexión con un timeout estricto de 5 segundos
        client.connect(MQTT_HOST, 8883, keepalive=10)
        client.loop_start()
        
        # Esperamos respuesta
        for _ in range(5):
            time.sleep(1)
            if resultado["rc"] != -1:
                break
        
        client.loop_stop()
        
        if resultado["ok"]:
            print("[✓] ¡Conexión exitosa por el puerto 8883! 🎉")
            return True
        else:
            print(f"[✗] Broker respondió con error (rc={resultado['rc']}) en puerto 8883.")
            return False
            
    except Exception as e:
        print(f"[✗] Error al intentar conectar al puerto 8883: {e}")
        return False

def probar_puerto_443_alpn():
    print("\n[2/2] Probando Puerto 443 con Extensión ALPN (AWS Bypass)...")
    try:
        client = mqtt.Client(client_id="jetson-diag-443", protocol=mqtt.MQTTv311)
        
        # Crear contexto SSL personalizado para habilitar ALPN
        ssl_context = ssl.create_default_context(ssl.Purpose.SERVER_AUTH, cafile=MQTT_CA_CERT)
        ssl_context.load_cert_chain(certfile=MQTT_CERT_FILE, keyfile=MQTT_KEY_FILE)
        ssl_context.set_alpn_protocols(["x-amzn-http-ca"])
        
        client.tls_set_context(ssl_context)
        
        resultado = {"ok": False, "rc": -1}
        def on_connect(c, u, f, rc):
            resultado["ok"] = (rc == 0)
            resultado["rc"] = rc
            c.disconnect()

        client.on_connect = on_connect
        
        # Conexión al puerto 443 con timeout de 5 segundos
        client.connect(MQTT_HOST, 443, keepalive=10)
        client.loop_start()
        
        # Esperamos respuesta
        for _ in range(5):
            time.sleep(1)
            if resultado["rc"] != -1:
                break
        
        client.loop_stop()
        
        if resultado["ok"]:
            print("[✓] ¡Conexión exitosa por el puerto 443 (ALPN Bypass)! 🎉")
            return True
        else:
            print(f"[✗] Broker respondió con error (rc={resultado['rc']}) en puerto 443.")
            return False
            
    except Exception as e:
        print(f"[✗] Error al intentar conectar al puerto 443 (ALPN): {e}")
        return False

success_8883 = probar_puerto_8883()
if not success_8883:
    print("\nEl puerto 8883 falló o se quedó en espera. Intentando bypass por puerto 443...")
    success_443 = probar_puerto_443_alpn()
    if success_443:
        print("\n[!] SUGERENCIA: Tu red bloquea el puerto MQTT 8883. Debes configurar el detector para usar el puerto 443 con ALPN.")
    else:
        print("\n[✗] Ambos puertos fallaron. Revisa el estado del certificado en AWS IoT Core (debe estar ACTIVO) y sus políticas.")
else:
    print("\n[✓] El puerto 8883 funciona perfectamente.")

print("----------------------------------------------------")
print("Diagnóstico finalizado.")
print("====================================================")
