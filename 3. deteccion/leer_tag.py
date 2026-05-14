import socket

# Configuración antena
ANTENNA_IP = "192.168.1.26"
PORT = 49152

def extraer_epc(raw: bytes) -> str | None:
    # Frame Yazneo: CC FF FF 20 05 LEN 00 30 00 | EPC (12 bytes)
    if len(raw) >= 21:
        return raw[9:21].hex().upper()
    return None

def leer_tag():
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.settimeout(10)
    try:
        print(f"Conectando a {ANTENNA_IP}:{PORT}...")
        sock.connect((ANTENNA_IP, PORT))
        print("Conectado. Acerca tu tarjeta/sticker a la antena...\n")

        while True:
            data = sock.recv(1024)
            if not data:
                break

            print(f"Raw hex: {data.hex().upper()}")
            epc = extraer_epc(data)
            if epc:
                print(f"\n{'='*40}")
                print(f"  TU TAG RFID ES:  {epc}")
                print(f"{'='*40}\n")
                print("Copia ese código y pégalo en el campo 'Tag RFID' del formulario.")
                print("Presiona Ctrl+C para salir.\n")

    except KeyboardInterrupt:
        print("\nSaliendo.")
    except Exception as e:
        print(f"Error: {e}")
    finally:
        sock.close()

if __name__ == "__main__":
    leer_tag()
