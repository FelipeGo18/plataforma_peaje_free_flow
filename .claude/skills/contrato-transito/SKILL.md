---
name: contrato-transito
description: Contrato de los eventos de tránsito entre la Jetson (edge) y el backend - payloads HTTP POST /api/transitos, /api/transitos/rfid y MQTT freeflow/camara, freeflow/rfid, campos obligatorios, formato de categoría, confianza y hora. Úsala al cambiar un script de 3. deteccion/, el MqttConsumerService, el TransitosController o cualquier cosa que produzca o consuma lecturas de placa o TAG.
---

# Contrato edge → backend

## Canales que existen hoy

| Canal | Productor | Consumidor en backend |
|---|---|---|
| HTTP `POST /api/transitos` | `jetson_unified.py`, `jetson_camara_live.py` (producción) | `TransitosController.Procesar` → `TransitosService.ProcesarAsync` |
| HTTP `POST /api/transitos/rfid` | `pruebaConexion.py`, `rfid_client.py` | `TransitosController.ProcesarRfid` → `ProcesarRfidAsync` |
| MQTT `freeflow/camara` | `jetson_detector.py` | `MqttConsumerService.ProcesarCamara` |
| MQTT `freeflow/rfid` | `antena_rfid_aws.py` | `MqttConsumerService.ProcesarRfid` |
| HTTP `POST /api/detecciones` | `jetson_streaming_script.py` | `DeteccionesService` (tabla `detecciones`, no cobra) |

Todos terminan en un solo caso de uso: `TransitosService.ProcesarAsync` (los de TAG pasan antes por `ProcesarRfidAsync`, que resuelve el vehículo por su TAG). Ese caso de uso deduplica por vehículo + pórtico, aplica la idempotencia por `transitoId` y funde cámara + RFID. Si cambias un canal, no crees otro.

## Evento de placa (HTTP `POST /api/transitos`)

```json
{
  "transitoId": "8f0e4c1a-2b7d-4e8a-9c55-1f2e3d4c5b6a",
  "porticoId": "P-PRINCIPAL",
  "timestamp": "2026-10-27T18:30:00.123Z",
  "placa": {
    "texto": "ABC123",
    "confianza": 0.97,
    "imagenUrl": "https://…/recorte.jpg"
  },
  "categoriaVehicular": "I",
  "origenDeteccion": "camara"
}
```

| Campo | Regla |
|---|---|
| `transitoId` | UUID v4 generado en el edge, único por tránsito. Reintentos del mismo tránsito reutilizan el mismo UUID (RN-03). |
| `porticoId` | Identificador estable del pórtico, desde `.env` (`PORTICO_ID`). |
| `timestamp` | Hora de **captura** en UTC, ISO 8601 con `Z`. No la hora de envío (RN-05). |
| `placa.texto` | Mayúsculas, sin espacios ni guiones. Formatos: `ABC123`, moto `ABC12D`. |
| `placa.confianza` | Entre 0 y 1. Hoy algunos scripts (`jetson_detector.py`, `jetson_streaming_script.py`) envían porcentaje 0–100: corrígelo si los tocas. |
| `categoriaVehicular` | Código tarifario: `MOTO`, `I`–`V`, `IE_*`. **Nunca** "Carro", "Bus", "Moto". Es una estimación; el backend usa la categoría del vehículo registrado si existe (RN-09). |
| `origenDeteccion` | `camara`, `rfid` o `camara+rfid`. |

## Evento de TAG (HTTP `POST /api/transitos/rfid`)

```json
{
  "rfidTag": "E28011700000020F1A2B3C4D",
  "porticoId": "P-PRINCIPAL",
  "timestamp": "2026-10-27T18:30:00.456Z",
  "categoriaVehicular": null
}
```

`rfidTag` es el EPC en hexadecimal, en mayúsculas. `transitoId` es opcional (si falta lo genera el backend). Un TAG sin vehículo entra como pendiente con placa `RFID` + últimos 8 caracteres del EPC.

## Mensajes MQTT (AWS IoT Core, QoS 1)

```json
// freeflow/camara
{ "placa": "ABC123", "porticoId": "P-PRINCIPAL", "confianza": 0.97, "imagenUrl": null, "categoria": "I" }

// freeflow/rfid
{ "epc": "E28011700000020F1A2B3C4D", "porticoId": "P-PRINCIPAL", "timestamp": 1793126400.456 }
```

`MqttConsumerService` acepta en ambos tópicos `transitoId` (opcional) y `timestamp` (ISO 8601 o segundos Unix). Si no llegan, genera el UUID y usa la hora de recepción, lo que debilita RN-03 y RN-05: los productores deben enviarlos. Hoy `antena_rfid_aws.py` ya manda `timestamp`; ninguno manda `transitoId`. La `confianza` en porcentaje (>1) se convierte a 0–1.

## Respuesta del backend

`TransitoResponseDto`: `id`, `transitoId`, `porticoId`, `placa`, `userId`, `categoria`, `categoriaEstimada`, `monto`, `estado`, `venceEn`, `pagadoCon`, `timestamp`, `imagenUrl`, `origenDeteccion`, `duplicado`. Una lectura repetida responde 200 con `duplicado: true` y los datos del tránsito original. El edge no toma decisiones con la respuesta; solo registra si el envío fue aceptado para sacarlo del buffer.

## Autenticación

Los endpoints HTTP exigen la cabecera `X-Portico-Key` igual a `Porticos:ApiKey` del backend (RN-34), salvo en modo simulación (`Simulacion:Habilitada=true`, el valor por defecto), donde se aceptan sin clave. Los productores leen la clave de `.env` (`PORTICO_KEY`) y la envían siempre.

## Al cambiar el contrato

1. Cambia el productor y el consumidor en el mismo PR.
2. Actualiza este archivo y, si aplica, `4. documentacion/arquitectura_capas.md` ("Contrato de salida").
3. Prueba con un evento real o con `curl` contra el backend local:
   ```bash
   curl -X POST http://localhost:5087/api/transitos -H "Content-Type: application/json" -d '{"transitoId":"…","porticoId":"P-PRUEBA","timestamp":"2026-10-27T18:30:00Z","placa":{"texto":"ABC123","confianza":0.97},"categoriaVehicular":"I"}'
   ```
   Ojo: contra el backend real, esto cobra la tarjeta del dueño de la placa.
