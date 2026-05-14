import socket
import time
import threading
import json
import requests

# =========================================================
# CONFIGURACIÓN DE LA ANTENA RFID (TCP/IP por LAN)
# =========================================================
RFID_IP = '192.168.1.200'  # Cambia por la IP de tu antena RFID
RFID_PORT = 6000           # Cambia por el puerto TCP de tu antena

# =========================================================
# CONFIGURACIÓN DEL BACKEND (API Web)
# =========================================================
API_URL = 'http://192.168.1.X:5087/api/transitos/rfid' # Cambia por la IP de tu servidor backend

def send_to_backend(epc_tag):
    """
    Envía la lectura del TAG al backend en .NET
    """
    try:
        payload = {
            "rfid_epc": epc_tag,
            "timestamp": time.time(),
            "antena_id": "portico_norte_1"
        }
        # print(f"[HTTP] Enviando a web: {payload}")
        # response = requests.post(API_URL, json=payload, timeout=2)
        # if response.status_code == 200:
        #     print("[HTTP] ¡Pago/Tránsito registrado en la web con éxito!")
    except Exception as e:
        print(f"[ERROR HTTP] No se pudo enviar a la web: {e}")

def process_rfid_data(raw_data):
    """
    Procesa la data binaria/hexadecimal que escupe la antena.
    Dependiendo de la marca (Zebra, Impinj, Chafon), la trama cambia.
    Aquí hacemos una limpieza básica asumiendo que el TAG viene en Hexadecimal.
    """
    try:
        # Convertimos los bytes a un string hexadecimal para poder extraer el EPC
        hex_data = raw_data.hex().upper()
        print(f"[RECV] Data cruda (Hex): {hex_data}")
        
        # TODO: Aquí debes ajustar la lógica según el manual de tu antena.
        # Muchas antenas mandan un encabezado, longitud, EPC y checksum.
        # Por ahora simulamos que encontramos un tag:
        
        # epc_tag = "E200001B..." 
        # send_to_backend(epc_tag)
        
    except Exception as e:
        print(f"[ERROR DATA] {e}")

def rfid_tcp_client():
    """
    Se conecta a la antena RFID por LAN y mantiene el socket abierto
    escuchando lecturas en tiempo real.
    """
    while True:
        print(f"[RFID] Intentando conectar a la antena {RFID_IP}:{RFID_PORT}...")
        client_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        client_socket.settimeout(5.0) # 5 segundos de timeout para intentar reconectar
        
        try:
            client_socket.connect((RFID_IP, RFID_PORT))
            print("[RFID] ¡Conectado a la antena exitosamente!")
            
            # Quitar el timeout una vez conectado para quedarse escuchando infinitamente
            client_socket.settimeout(None) 
            
            # Bucle infinito escuchando los TAGs
            while True:
                data = client_socket.recv(1024)
                if not data:
                    print("[RFID] La antena cerró la conexión.")
                    break
                
                process_rfid_data(data)
                
        except (socket.timeout, ConnectionRefusedError):
            print("[RFID] Antena no responde o conexión rechazada. Reintentando en 3 segundos...")
            time.sleep(3)
        except Exception as e:
            print(f"[RFID] Error inesperado en el socket: {e}")
            time.sleep(3)
        finally:
            client_socket.close()

if __name__ == "__main__":
    print("Iniciando servicio de lectura RFID para Jetson Nano...")
    # Ejecutamos el cliente en un hilo para que no bloquee tu script de YOLO/Cámara en un futuro
    rfid_thread = threading.Thread(target=rfid_tcp_client, daemon=True)
    rfid_thread.start()
    
    # Mantenemos el programa principal vivo
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("Saliendo del programa...")
