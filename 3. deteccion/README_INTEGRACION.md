# Integración Sistema de Detección con Backend y Pagos

## Cambios Realizados

### 1. Mapeo de Categorías Vehiculares
- ✅ Agregado diccionario `CATEGORIA_TARIFARIA` que mapea tipos de vehículo a categorías tarifarias
- ✅ Modificada función `post_to_backend()` para enviar categoría ("I", "II", etc.) en lugar de tipo ("Carro", "Moto")

### 2. Configuración Dinámica
- ✅ Soporte para variables de entorno con `python-dotenv`
- ✅ Todas las configuraciones ahora son configurables via archivo `.env`
- ✅ Creado archivo `.env.example` como plantilla

### 3. Logs Mejorados
- ✅ Logs detallados en Jetson mostrando: estado, monto, userId, categoría
- ✅ Logs mejorados en backend C# para Stripe y proceso de cobro
- ✅ Información de debugging para rastrear flujo completo

## Configuración

### 1. Crear archivo `.env` en `/3. deteccion/`

Copia `.env.example` a `.env` y ajusta los valores:

```bash
cp .env.example .env
```

Edita `.env` con tus valores:
```bash
# URL del backend (usar Cloudflare Tunnel o dominio permanente)
BACKEND_URL=https://tu-dominio.com/api/transitos

# ID del pórtico
PORTICO_ID=P-PRINCIPAL

# Configuración de Supabase
SUPABASE_URL=https://gwmteezsgsswercbmlji.supabase.co
SUPABASE_ANON_KEY=tu_anon_key

# MediaMTX
MEDIA_MTX_IP=100.105.1.63
CAMARA_ID=camara1

# Rutas (ajustar según tu sistema)
VIDEO_PATH=/home/labiot/felipe/yolo-alpr/placas_procesado_720p.mp4
MODEL_PATH=/home/labiot/felipe/yolo-alpr/entrenamiento1280x1280/runs/detect/train6/weights/best.pt

# Cooldown entre detecciones de la misma placa (segundos)
COOLDOWN_SEG=5
```

### 2. Instalar dependencia `python-dotenv`

```bash
pip install python-dotenv
```

## ⚠️ IMPORTANTE: Lógica de Categorías

El sistema usa **DOS fuentes** para la categoría:

### 1. Vehículo REGISTRADO (Prioridad ✅)
- **Usa la categoría de la Base de Datos** (la que el usuario eligió al registrar)
- El Jetson detecta visualmente, pero **el backend IGNORA** esa detección
- Ejemplo: Usuario registra BMW como categoría IV → siempre cobra tarifa IV

### 2. Vehículo NO REGISTRADO (Infracción ⚠️)
- **Usa la categoría estimada por visión** (detección de YOLO)
- El Jetson mapea el tipo detectado a categoría tarifaria
- Ejemplo: Bus no registrado → Jetson detecta "Bus" → mapea a categoría III

## Mapeo Visual (Solo para Infracciones)

| Tipo Detectado | Categoría Estimada | Tarifa Ejemplo |
|----------------|-------------------|----------------|
| Moto           | I                 | $5.000 COP     |
| Carro          | II                | $8.000 COP     |
| Taxi           | II                | $8.000 COP     |
| Bus            | III               | $12.000 COP    |
| Camión         | IV                | $18.000 COP    |
| Vehículo       | II (default)      | $8.000 COP     |

## Preparación de Datos de Prueba

### SQL para crear tarifas en Supabase:

```sql
-- Verificar si existen tarifas
SELECT * FROM tarifas WHERE categoria IN ('I', 'II', 'III', 'IV', 'V');

-- Si no existen, crearlas:
INSERT INTO tarifas (id, categoria, valor, vigencia_desde) VALUES
  (gen_random_uuid()::text, 'I', 5000, now()),
  (gen_random_uuid()::text, 'II', 8000, now()),
  (gen_random_uuid()::text, 'III', 12000, now()),
  (gen_random_uuid()::text, 'IV', 18000, now()),
  (gen_random_uuid()::text, 'V', 25000, now())
ON CONFLICT DO NOTHING;
```

### SQL para crear vehículo de prueba:

```sql
-- Reemplaza 'TU_USER_ID' con el userId real de Supabase Auth
INSERT INTO vehiculos (id, user_id, placa, marca, modelo, anio, categoria, activo, creado_en)
VALUES (
  gen_random_uuid()::text,
  'TU_USER_ID',
  'ABC123',
  'Toyota',
  'Corolla',
  2020,
  'II',
  true,
  now()
);
```

## Ejemplo Real: ¿Qué Categoría se Cobra?

### Caso 1: Tu BMW Registrado como Categoría IV
```
1. Registras tu BMW, placa ABC123, categoría "IV" (Lujo) en el frontend
2. Pasas por el pórtico
3. Jetson detecta: "Carro" (tipo visual) → mapea a "II"
4. Jetson envía: placa="ABC123", categoriaVehicular="II"
5. Backend busca ABC123 en BD → encuentra: categoria="IV" ✓
6. Backend usa "IV" (IGNORA el "II" del Jetson)
7. Te cobra $18.000 (tarifa de categoría IV)
```

**✅ Resultado: Cobra según la categoría que TÚ registraste, NO la que detecta la cámara**

### Caso 2: Vehículo NO Registrado
```
1. Placa XYZ999 pasa (no está en BD)
2. Jetson detecta: "Bus" → mapea a "III"
3. Jetson envía: placa="XYZ999", categoriaVehicular="III"
4. Backend NO encuentra XYZ999 en BD
5. Backend usa "III" (la estimación del Jetson)
6. Marca infracción con monto de $12.000 (tarifa categoría III)
```

**⚠️ Resultado: Usa la estimación visual porque no hay datos registrados**

## Escenarios de Prueba

### Escenario 1: Vehículo Registrado con Stripe ✅

**Setup**:
1. Usuario registrado en frontend
2. Vehículo con placa `ABC123` registrado
3. Tarjeta Stripe de prueba guardada: `4242 4242 4242 4242`

**Ejecutar**:
```bash
python3 jetson_unified.py
```

**Resultado esperado**:
```
Detectada placa: ABC123 (Confianza: 98.5%)
✓ Backend: ABC123 → Estado: cobrado | Monto: $8000 | User: 123e4567... | Categoría: II
```

**En backend**:
```
[Tránsito] Procesando: ABC123 | User: 123e4567... | Categoría: II | Monto: $8000
[Cobro] ✓ Stripe exitoso para ABC123
```

### Escenario 2: Fallback a Saldo Prepago 💰

**Setup**:
- Usuario sin tarjeta guardada
- Saldo ≥ $8.000 COP

**Resultado esperado**:
```
[Cobro] Stripe falló, intentando saldo prepago...
[Cobro] ✓ Saldo prepago exitoso para ABC123 (Saldo: $50000)
```

### Escenario 3: Vehículo NO Registrado ⚠️

**Setup**:
- Placa `XYZ999` no existe en BD

**Resultado esperado**:
```
✓ Backend: XYZ999 → Estado: infraccion | Monto: $8000 | User: NO REGISTRADO | Categoría: II
```

### Escenario 4: Deduplicación 🔄

**Setup**:
- Detectar misma placa 2 veces en 30 segundos

**Resultado esperado**:
- Primera detección: `Estado: cobrado`
- Segunda detección: Retorna mismo tránsito (no cobra doble)

## Verificación en Stripe Dashboard

1. Ir a: https://dashboard.stripe.com/test/payments
2. Buscar PaymentIntent con descripción: "Peaje P-PRINCIPAL — placa ABC123"
3. Verificar:
   - Status: `succeeded`
   - Amount: `8000` (COP)
   - Customer ID matches

## Troubleshooting

### Error: "Module 'dotenv' not found"
```bash
pip install python-dotenv
```

### Error: Backend no responde
- Verificar que backend esté corriendo: `dotnet run` en `/1. backend/FreeFlow.Api/`
- Verificar URL en `.env` o variable `BACKEND_URL`
- Probar endpoint manualmente:
```bash
curl -X POST http://localhost:5087/api/transitos \
  -H "Content-Type: application/json" \
  -d '{
    "transitoId": "test-123",
    "porticoId": "P-PRINCIPAL",
    "timestamp": "2026-05-10T12:00:00Z",
    "placa": {"texto": "ABC123", "confianza": 0.99},
    "categoriaVehicular": "II"
  }'
```

### Error: Categoría no encontrada en tarifas
- Ejecutar SQL de creación de tarifas (ver arriba)
- Verificar que existan registros: `SELECT * FROM tarifas;`

### Stripe cobra pero estado queda "pendiente"
- Verificar logs del backend para ver mensaje de error específico
- Verificar que `StripeCustomerId` esté guardado en tabla `cuenta`

## Siguiente Paso: Testing End-to-End

1. ✅ Iniciar backend: `cd "1. backend/FreeFlow.Api" && dotnet run`
2. ✅ Crear datos de prueba (SQL arriba)
3. ✅ Configurar `.env` en `/3. deteccion/`
4. ✅ Ejecutar Jetson: `python3 jetson_unified.py`
5. ✅ Observar logs en ambos lados
6. ✅ Verificar en Stripe dashboard
7. ✅ Verificar en frontend: historial de movimientos

## Logs de Ejemplo (Flujo Exitoso)

**Jetson**:
```
[INFO] Iniciando pipeline unificado...
[YOLO] Frame 30: Detectada placa: ABC123 (Confianza: 98.5%)
[OCR] Texto: ABC123 | Tipo: Carro
✓ Backend: ABC123 → Estado: cobrado | Monto: $8000 | User: 123e4567-e89b-12d3-a456-426614174000 | Categoría: II
```

**Backend**:
```
[Tránsito] Procesando: ABC123 | User: 123e4567-e89b-12d3-a456-426614174000 | Categoría: II | Monto: $8000
[Cobro] ✓ Stripe exitoso para ABC123
```

**Stripe Dashboard**:
```
✓ Payment succeeded
  Amount: $8,000 COP
  Customer: cus_xxxxx
  Description: Peaje P-PRINCIPAL — placa ABC123
```
