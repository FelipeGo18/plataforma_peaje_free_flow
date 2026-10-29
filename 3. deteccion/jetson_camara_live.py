"""Detector de producción del pórtico (servicio freeflow_detector en la Jetson).

Lee el stream principal de la cámara, sigue los vehículos dentro de la zona de
captura (ZONA) y, cuando uno termina de pasar por ella, lee su placa en las fotos de
alta resolución guardadas en memoria y publica un solo tránsito en POST /api/transitos. El código está en portico/ y
toda la configuración viene de .env (ver .env.example).

Prueba con un video, sin llamar al backend:
    python jetson_camara_live.py --fuente video.mp4 --simulacion
"""

from portico.pipeline import main

if __name__ == "__main__":
    main()
