# Concepto Operacional: Plataforma de Peaje Free-Flow Inteligente

> Version 1.0 · Mayo 2026 · Colombia · Compatible con IP/REV (Colpass) · ANI / INVIAS

---

## 1. Vision General del Modelo Operacional

La Plataforma de Peaje Free-Flow opera como un **sistema distribuido Edge-to-Cloud** con tres capas operacionales diferenciales: infraestructura fisica (porticos), procesamiento central (backend cloud), e interfaces de usuario (web/app). Cada capa tiene responsabilidades claras, protocolos de comunicacion definidos, y procedimientos de contingencia documentados.

### 1.1 Principios Operacionales

| Principio | Descripcion |
|-----------|-------------|
| **Cero detencion** | El vehiculo nunca frena. El cobro es 100% electronico y automatico. |
| **Tolerancia a fallos** | Cada componente opera de forma independiente. Si uno falla, el sistema continua con rutas alternas. |
| **Offline-first en el portico** | La Jetson opera hasta 4 horas sin conexion al datacenter, con buffer local y sincronizacion automatica. |
| **Auditoria inmutable** | Cada accion del sistema genera un log inmutable con quien, cuando, que y resultado. |
| **Privacidad por diseno** | Las imagenes de placas se eliminan a los 6 meses. Los datos financieros se retienen 5 anos. |

---

## 2. Estructura Organizacional y Roles

### 2.1 Equipo Operativo

| Rol | Responsabilidades | Turno | Reporta a |
|-----|-------------------|-------|-----------|
| **Administrador del Sistema (SuperAdmin)** | Gestion global de la plataforma SaaS. Configuracion de integraciones (RUNT, SIMIT, DIAN, IP/REV). Gestion de usuarios staff. Parametros globales del motor LPR. | L-V, 8am-6pm | Director de Operaciones |
| **Supervisor de Peaje** | Supervision de 1 o mas estaciones. Revisa conciliaciones financieras diarias. Aprueba tarifas. Escala incidentes criticos. | L-V, 6am-10pm | Gerente Regional |
| **Operador de Peaje** | Monitoreo en vivo del portico. Atencion de alertas LPR/RFID. Gestion de infracciones. Revision de transacciones discrepantes. Reportes financieros basicos. | 24/7, turnos de 8h | Supervisor |
| **Tecnico de Campo** | Instalacion y mantenimiento de hardware (camaras, Jetson, RFID). Calibracion de equipos. Respuesta a alertas de mantenimiento predictivo. | L-S, 7am-7pm (on-call nocturno) | Supervisor |
| **Soporte al Cliente (PQR)** | Atencion de peticiones, quejas y reclamos. Verificacion de cobros erroneos. Gestion de reversiones dentro de los 5 dias habiles. | L-S, 7am-9pm | Coordinador PQR |
| **Equipo de Desarrollo** | Mantenimiento y evolucion de backend (.NET), frontend (React), motor LPR (Python). Parches de seguridad. Nuevas integraciones. | L-V, flexible (on-call para incidentes criticos) | CTO |

### 2.2 Matriz de Escalamiento

| Nivel | Condicion | Tiempo de respuesta | Ejemplo |
|-------|-----------|-------------------|---------|
| **L1 - Operador** | Alerta automatica, error transitorio | < 5 minutos | LPR con confianza < 85%, saldo bajo |
| **L2 - Supervisor** | Error repetitivo, caida de 1 camara | < 15 minutos | 3+ transacciones fallidas en 10 min |
| **L3 - Tecnico de Campo** | Falla de hardware, desconexion de portico | < 30 minutos (diurno) / < 2h (nocturno) | Camara offline, Jetson sin reportar health |
| **L4 - SuperAdmin / Desarrollo** | Caida total de sistema, brecha de seguridad | < 1 hora | Backend caido, infiltration detectada, desconexion total |

---

## 3. Procesos Operacionales Principales

### 3.1 Proceso de Cobro en Tiempo Real (Core Process)

Este es el proceso central del sistema. Ocurre en menos de 500 ms desde que el vehiculo entra al rango de deteccion hasta que se confirma el cobro.

```
Vehiculo entra al portico
        |
        v
[Sensor presencia activa camaras]
        |
        v
[Camara frontal + trasera capturan placa]
        |
        v
[Motor OCR en Jetson procesa imagen] --> Confianza >= 97%?
        |                                        |
        | SI                                      | NO
        v                                        v
[Busca placa en BD usuarios]            [Lector RFID lee TAG]
        |                                        |
        | Encontrada                      | TAG detectado?
        v                                 |        |
[Debitar metodo de pago registrado]      | SI     | NO
        |                                 |        |
        | Exitoso?                         v        v
        | SI / NO (reintento metodo 2)  [Cobrar via IP/REV]  [Registrar infraccion]
        |                                 |        |
        v                                 v        v
[Generar DEE (DIAN)]              [Generar DEE]  [Evidencia + SIMIT]
        |                                 |        |
        v                                 v        v
[Notificar usuario (push/SMS)]    [Notificar]   [Notificar propietario RUNT]
```

**Tiempos objetivo por ruta:**

| Ruta | Tiempo maximo | SLA |
|------|--------------|-----|
| LPR directo (placa registrada) | 300 ms | 99.5% |
| Fallback TAG RFID | 400 ms | 99.0% |
| Infraccion (sin pago) | 500 ms | 98.0% |

### 3.2 Proceso de Deduplicacion de Cobros

**Regla critica**: Un vehiculo no puede ser cobrado mas de una vez por el mismo portico dentro de una ventana de 30 segundos.

```
Transito recibido (transitoId UUID)
        |
        v
[Verificar transitoId en cache Redis]
        |
        | Ya existe?
        | SI --> Rechazar (log de auditoria)
        | NO
        v
[Verificar (placa + portico + 30 seg)]
        |
        | Ya existe cobro?
        | SI --> Rechazar duplicado
        | NO
        v
[Procesar cobro normalmente]
        |
        v
[Registrar transitoId en cache con TTL 30 seg]
```

### 3.3 Proceso de Pago Posterior Manual (72 horas)

Para transitos donde no se logro cobrar automaticamente:

```
Transito sin cobro exitoso
        |
        v
[Notificar al usuario: push + SMS + email (dentro de 5 min)]
        |
        v
[Mostrar transito pendiente en portal/app del usuario]
        |
        v
[Usuario ingresa al modulo "Pagos Pendientes"]
        |
        v
[Usuario selecciona transito y paga] --> DEE generado --> Transito cerrado
        |
        | 72 horas sin pago?
        v
[Intentar debito automatico al metodo registrado]
        |
        | Falla de nuevo?
        v
[Registrar infraccion formal + reportar al SIMIT]
```

### 3.4 Proceso de Conciliacion Financiera Diaria

```
Cada dia a las 23:59 COP
        |
        v
[Ejecutar trabajo automatico de conciliacion]
        |
        v
[Contar transacciones LPR exitosas]
[Contar transacciones TAG exitosas]
[Contar infracciones registradas]
[Contar pagos posteriores manuales]
[Contar reversiones aplicadas]
        |
        v
[Comparar contra recibos de pasarelas de pago]
[Comparar contra reportes de intermediarios TAG]
        |
        v
[Generar reporte de discrepancias]
        |
        v
[Clasificar discrepancias:
  - Monto diferente: escalar a supervisor
  - Transaccion sin DEE: regenerar con DIAN
  - Cobro sin transito asociado: reversar]
        |
        v
[Enviar reporte a supervisor y ANI/INVIAS]
[Archivar en logs inmutables (5 anos)]
```

---

## 4. Procedimiento de Arranque y Cierre del Sistema

### 4.1 Arranque Ordenado (Cold Start)

El sistema debe arrancar en el siguiente orden estricto:

| Orden | Componente | Verificacion | Tiempo estimado | Responsable |
|-------|-----------|-------------|----------------|------------|
| 1 | **Base de datos PostgreSQL** | `pg_isready` retorna OK | 30 seg | DevOps / auto |
| 2 | **Backend .NET** | Health check `GET /health` retorna 200 | 45 seg | DevOps / auto |
| 3 | **MediaMTX** | `GET :8889/v3/paths/list` muestra camara1 | 10 seg | Operador |
| 4 | **Jetson (script LPR)** | Log: `[INFO] Iniciando streaming RTSP` | 60 seg | Tecnico campo |
| 5 | **SignalR Hub** | WebSocket conectado desde frontend | Incluido en paso 2 | Automatico |
| 6 | **Servicios de integracion** | Verificar conectividad: RUNT API, DIAN web service, pasarela de pagos | 2 min | SuperAdmin |
| 7 | **Frontend web** | Accesible en URL de produccion | 15 seg | DevOps / auto |

**Tiempo total de arranque**: ~5 minutos desde frio.

### 4.2 Cierre Ordenado (Graceful Shutdown)

| Orden | Componente | Accion |
|-------|-----------|--------|
| 1 | **Jetson** | Detener script Python. El buffer local almacena los ultimos transitos. |
| 2 | **Frontend** | Mostrar banner de mantenimiento programado. |
| 3 | **Backend** | Esperar que transitos en proceso terminen (max 2 seg). Flush de colas. |
| 4 | **MediaMTX** | Detener streams. |
| 5 | **Base de datos** | Checkpoint y cierre. |

### 4.3 Procedimiento de Emergencia

| Escenario | Accion inmediata | Responsable |
|-----------|----------------|------------|
| Caida total del backend | Jetson entra en modo offline (buffer local). Se sincroniza al recuperar conexion. | Operador + DevOps |
| Caida de pasarela de pagos | Cobros fallidos se registran como "pendiente". Se reintenta cada 30 min. Se notifica al usuario. | Operador |
| Caida de conexion a DIAN | Transitos se procesan DEE temporal local. Se generan DEEs reales al recuperar conexion (max 48h). | SuperAdmin |
| Caida de camara LPR | Operador recibe alerta. Si 1 camara: sistema opera con la otra (redundancia). Si ambas: leer solo TAG. | Tecnico campo |
| Caida completa de portico | Portico se marca como offline. Vehiculos se redirigen si hay portico alterno. Transitos en buffer se procesan al recuperar. | Supervisor |

---

## 5. Operaciones de Monitoreo

### 5.1 Dashboard del Operador (Tiempo Real)

La vista `/operador/monitoreo-vivo` es el centro de comando. Contiene:

| Componente | Fuente de datos | Actualizacion |
|-----------|----------------|---------------|
| **Reproductor de video (WebRTC)** | MediaMTX → Jetson | Tiempo real (< 500ms latencia) |
| **Feed de transitos (SignalR)** | Backend .NET Hub | Tiempo real (WebSocket push) |
| **Indicadores de salud del hardware** | `GET /api/health/portico/{id}` | Cada 60 seg |
| **Contador de transitos por hora** | Backend aggregation | Cada 1 min |
| **Alertas activas** | Backend event system | Tiempo real |

### 5.2 Metricas de Salud del Hardware

Cada Jetson reporta cada 60 segundos al backend:

| Metrica | Umbral normal | Umbral alerta | Umbral critico | Accion automatica |
|---------|--------------|---------------|----------------|-------------------|
| Temperatura GPU | < 70°C | 70-80°C | > 80°C | Notificacion + reduccion carga |
| Uso de memoria | < 70% | 70-85% | > 85% | Notificacion |
| Espacio en buffer offline | < 50% | 50-80% | > 80% | Notificacion + priorizar sincronizacion |
| Latencia de respuesta OCR | < 100 ms | 100-200 ms | > 200 ms | Notificacion |
| Camaras activas | 2/2 | 1/2 | 0/2 | Escalar a L3 |
| Tiempo sin conexion al backend | 0 min | 1-60 min | > 240 min | Alerta critica |
| Lectores RFID activos | 1/1 | 0/1 | 0/1 | Escalar a L3 |

### 5.3 KPIs Operativos Diarios

El operador consulta estos KPIs cada turno:

| KPI | Formula | Target | Fuente |
|-----|---------|--------|--------|
| **Tasa de precision LPR** | Lecturas correctas / total lecturas | >= 97% | Backend |
| **Tasa de infraccion** | Infracciones / total transitos | < 8% | Backend |
| **Tiempo medio de cobro** | Promedio tiempo confirmacion cobro | < 300 ms | Backend |
| **Disponibilidad del sistema** | Tiempo operativo / tiempo total | >= 99.9% | Monitoreo |
| **Transitos por hora** | Total transitos / horas operativas | Variable | Backend |
| **Tasa de pago posterior exitoso** | Pagos dentro 72h / total pendientes | >= 40% | Backend |
| **Conciliacion: discrepancias** | Montos discrepantes / total transacciones | < 0.1% | Conciliacion |

---

## 6. Procedimientos de Mantenimiento

### 6.1 Mantenimiento Preventivo

| Actividad | Frecuencia | Responsable | Duracion |
|-----------|-----------|-------------|---------|
| Limpieza de lentes de camaras | Semanal | Tecnico campo | 15 min/portico |
| Calibracion de angulo de camara | Mensual | Tecnico campo | 30 min/portico |
| Verificacion de iluminacion IR | Mensual | Tecnico campo | 20 min/portico |
| Actualizacion de modelo OCR | Trimestral | Equipo desarrollo | Ventana 2am-5am |
| Backup completo de base de datos | Diario (automatizado) | DevOps | 30 min |
| Prueba de failover de base de datos | Mensual | DevOps | 1 hora |
| Prueba de restauracion de backup | Trimestral | DevOps | 2 horas |
| Auditoria de seguridad (pentesting) | Anual | Tercero certificado | 1 semana |
| Rotacion de claves API | Trimestral | SuperAdmin | 2 horas |
| Revision de logs de auditoria | Semanal | SuperAdmin | 1 hora |

### 6.2 Mantenimiento Correctivo

| Tipo de falla | Procedimiento | Tiempo maximo de resolucion |
|---------------|-------------|----------------------------|
| Camara LPR offline | Reemplazo de camara o cableado. Verificar conexion. | 2 horas (diurno) / 4 horas (nocturno) |
| Jetson sin responder | Reinicio remoto. Si falla, despliegue de Jetson de respaldo. | 1 hora |
| Lector RFID no detecta | Verificar antena y conexion USB/Serial. Reemplazar si necesario. | 4 horas |
| Backend caido | Failover automatico a instancia secundaria. Si no, reinicio manual. | 30 min (SLA 99.9%) |
| Pasarela de pagos rechaza | Cambiar a pasarela alternativa. Si no hay, registrar como pendiente. | 5 minutos |
| Desincronizacion de datos | Ejecutar trabajo de conciliacion manual. Verificar logs. | 4 horas |

### 6.3 Mantenimiento Programado (Ventanas)

| Tabla de ventanas | | |
|-------------------|---|---|
| **Ventana baja demanda** | 2:00 AM - 5:00 AM | Actualizaciones de software, deploy, cambios de configuracion |
| **Ventana media** | 5:00 AM - 7:00 AM | Calibracion de hardware, pruebas |
| **Zona roja (sin mantenimiento)** | 7:00 AM - 10:00 PM | Solo incidentes criticos con aprobacion del supervisor |

---

## 7. Operacion Offline del Portico

### 7.1 Flujo Offline

Cuando la Jetson pierde conexion con el backend:

```
Jetson detecta perdida de conexion
        |
        v
[Activar modo offline automaticamente]
        |
        v
[Almacenar transitos en buffer local (SQLite)]
        | - Transito completo (placa, TAG, imagenes, timestamp)
        | - Maximo 4 horas de buffer
        | - Disco suficiente para ~15,000 transitos
        |
        v
[Continuar procesamiento LPR + TAG localmente]
        | - Cobro no se puede realizar sin backend
        | - Se marca cada transito como "pendiente_offline"
        |
        v
[Reportar health cada 60 seg (si conexion parcial)]
        |
        v
[Al recuperar conexion...]
        |
        v
[Sincronizar buffer en orden FIFO]
        | - Enviar transitos pendientes al backend
        | - Backend procesa cada transito normalmente
        | - Generar DEEs retrospectivos (max 48h)
        | - Notificar usuarios de transitos pendientes
```

### 7.2 Limitaciones del Modo Offline

| Funcionalidad | Online | Offline | Observacion |
|--------------|--------|---------|-------------|
| Captura y reconocimiento de placa | SI | SI | Procesamiento local completo |
| Lectura de TAG RFID | SI | SI | Lectura local, sin verificacion de saldo |
| Cobro automatico (debito) | SI | NO | Requiere backend |
| Generacion de DEE | SI | NO | Requiere DIAN |
| Notificacion al usuario | SI | NO | Requiere backend |
| Video en vivo para operador | SI | SI (buffer local) | Se transmite al recuperar |
| Reporte de infraccion al SIMIT | SI | NO | Se envian al recuperar |
| Conciliacion financiera | SI | NO | Se ejecuta al recuperar |

---

## 8. Gestion de Datos y Cumplimiento

### 8.1 Ciclo de Vida de Datos

| Tipo de dato | Retencion | Eliminacion | Normativa |
|-------------|-----------|-------------|-----------|
| Imagenes de placas | 6 meses | Eliminacion automatica | Ley 1581/2012 |
| Transitos (registro sin imagen) | 5 anos | Archivo historico | DIAN / Codigo Tributario |
| Registros financieros (DEEs) | 5 anos minimo | Archivo historico | Resolucion DIAN 000165/2023 |
| Logs de auditoria | 5 anos | Archivo historico | CONPES 3995 |
| Datos de medios de pago | No se almacenan | N/A - tokenizados | PCI-DSS |
| Historial de ubicacion GPS | No se almacena | N/A | Ley 1581/2012 |
| Logs de acceso (login) | 1 ano | Eliminacion automatica | RBAC interno |

### 8.2 Procedimiento de Atencion de Derechos Habeas Data (Ley 1581)

| Derecho | Plazo legal | Plazo interno | Procedimiento |
|---------|------------|--------------|---------------|
| **Consulta** | 10 dias habiles | 5 dias habiles | Usuario solicita via portal o PQR. Sistema genera reporte de datos asociados a su placa/cuenta. |
| **Correccion** | 15 dias habiles | 10 dias habiles | Usuario identifica dato erroneo. Sistema verifica contra RUNT. Si procede, actualiza. |
| **Supresion** | 15 dias habiles | 10 dias habiles | Usuario solicita eliminar datos. Se eliminan imagenes (inmediato). Registros financieros se anonimizan (mantienen 5 anos por ley tributaria). |

### 8.3 Generacion de DEE (Documento Electronico Equivalente)

```
Transito exitoso (cobro confirmado)
        |
        v
[Backend genera DEE con datos obligatorios]
        | - Numero consecutivo
        | - Fecha y hora del transito
        | - Placa del vehiculo
        | - Categoria vehicular
        | - Valor del peaje
        | - Portico y carril
        | - Identificacion del operador
        |
        v
[Firma digital del DEE]
        |
        v
[Enviar a DIAN en tiempo real via web service]
        |
        | DIAN responde OK?
        | SI --> DEE registrado como valido
        | NO --> Encolar reintento (max 3 intentos en 24h)
        |       --> Si falla, alertar a SuperAdmin
        v
[Disponible para descarga del usuario en portal]
```

**Campos obligatorios del DEE (Resolucion DIAN 0008/2024):**
- Numero de consecutivo
- Fecha de emision
- Identificacion del adquirente (placa o NIT)
- Valor del peaje por categoria
- Identificacion del operador (NIT)
- Firma electronica

---

## 9. Conciliacion y Reporteria Financiera

### 9.1 Conciliacion Diaria (Automatizada)

Se ejecuta a las 23:59 COP cada dia:

| Paso | Descripcion | Accion si discrepancia |
|------|------------|----------------------|
| 1 | Contar transitos LPR exitosos vs DEEs generados | Regenerar DEEs faltantes |
| 2 | Contar transitos TAG vs reportes de intermediarios | Escalar a supervisor si > 0.5% diferencia |
| 3 | Comparar cobros en pasarela vs registros internos | Reversar cobros sin transito asociado |
| 4 | Verificar reversiones aplicadas correctamente | Re-aplicar si fallaron |
| 5 | Verificar infracciones reportadas al SIMIT | Re-enviar si hay falla |

### 9.2 Reportes Obligatorios

| Reporte | Frecuencia | Destinatario | Contenido |
|---------|-----------|--------------|-----------|
| **Reporte diario de operaciones** | Diario | Supervisor interno | Transitos, cobros, infracciones, disponibilidad |
| **Reporte semanal de conciliacion** | Semanal (lunes) | Gerencia + ANI | Ingresos vs cobrados, discrepancias, conciliacion TAG |
| **Reporte mensual financiero** | Mensual (dia 1) | ANI / INVIAS | Ingresos totales, desglose por categoria, DEEs generados |
| **Reporte mensual de infracciones** | Mensual | SIMIT / Policvia | Infracciones reportadas, pagadas, pendientes |
| **Reporte trimestral de mantenimiento** | Trimestral | Gerencia | Disponibilidad, incidencias, KPIs operativos |
| **Reporte anual de seguridad** | Anual | ANI / SIC | Resultados pentesting, medidas correctivas, cumplimiento Ley 1581 |

### 9.3 Formato de Reporte Diario (Ejemplo)

```
=====================================================
 REPORTE DIARIO DE OPERACIONES
 Portico: CHUSACA-001 | Fecha: 2026-05-02
=====================================================

 TRANSITOS
   Total vehiculos:      11,847
   LPR exitoso:           9,241 (78.0%)
   TAG exitoso:           2,489 (21.0%)
   Infraccion:              948 (8.0%)
   Pago posterior (72h):    169 (1.4%)

 COBROS
   Ingresos totales:     COP $48,572,700
   LPR directo:          COP $37,762,110
   TAG (IP/REV):         COP $10,310,600
   Pago posterior:        COP $    500,000
   Pendiente cobro:       COP $  124,990

 PRECISION LPR
   Tasa de reconocimiento:  97.2% (target >= 97%)
   Confianza promedio:       96.8%

 DISPONIBILIDAD
   Sistema:     99.97%
   Camara 1:    100.00%
   Camara 2:     99.85%
   RFID:         99.92%

 ALERTAS
   14:32 - Camara 2 temperatura 72°C (alerta)
   19:45 - 3 transitos con confianza < 85% en 10 min

=====================================================
```

---

## 10. Procedimiento de Registro de Usuario (5 Pasos)

El flujo de registro debe completarse en **maximo 5 minutos** (RNF-012):

```
PASO 1: Datos Personales
  | - Nombre completo, correo, telefono
  | - Autenticacion: email/contrasena o Google OAuth
  | - Validacion: formato email, contrasena segura
  v

PASO 2: Vehiculo (Placa)
  | - Ingresar placa (formato colombiano: ABC123)
  | - Verificacion en tiempo real contra RUNT
  | - Si placa no existe o esta reportada como robada: rechazar
  | - Hasta 5 placas (persona natural) o 500 (empresa)
  v

PASO 3: Verificacion RUNT
  | - Confirmar datos del vehiculo (marca, linea, tipo)
  | - Confirmar que el usuario es propietario o autorizado
  | - Categoria vehicular automatica (I a VII)
  v

PASO 4: Metodo de Pago
  | - Tarjeta de credito/debito (tokenizada via Wompi)
  | - PSE (debito bancario)
  | - Billetera digital (Nequi, Daviplata)
  | - Saldo prepago en cuenta
  | - Metodo principal + metodo de respaldo (2FA para cambios)
  v

PASO 5: Confirmacion
  | - Resumen de datos ingresados
  | - Aceptacion de politica de tratamiento de datos (Ley 1581)
  | - Aceptacion de terminos y condiciones
  | - Activacion inmediata de la cuenta
  v

[CUENTA ACTIVA - Listo para transitar]
```

---

## 11. Operacion de Infracciones

### 11.1 Flujo de Infraccion

```
Vehiculo transita sin medio de pago valido
(LPR sin cuenta + TAG no detectado o invalido)
        |
        v
[Sistema registra infraccion automatica]
        | - Imagen frontal + trasera de placa
        | - Timestamp exacto (milisegundos)
        | - Portico, carril, categoria vehicular
        | - UUID de transito (para deduplicacion)
        |
        v
[Consulta RUNT para obtener datos del propietario]
        |
        v
[Notificar al propietario dentro de 48 horas]
        | - Correo certificado electronico
        | - SMS al celular registrado
        | - Push notification si tiene la app
        |
        v
[Reportar al SIMIT para bloqueo de tramites]
        |
        v
[Propietario puede pagar con descuento 50% dentro de 5 dias habiles]
        | - Pago en la plataforma o en puntos autorizados
        | - Despues de 5 dias: monto completo
        |
        v
[Si no paga despues de 30 dias: proceso cobro juridico]
```

### 11.2 Evidencia de Infraccion

Cada infraccion almacena de forma inmutable:

| Dato | Tipo | Retencion |
|------|------|-----------|
| Imagen frontal del vehiculo | JPEG/WEBP | 6 meses (Ley 1581) |
| Recorte de la placa (ROI) | JPEG/WEBP | 6 meses |
| Score de confianza OCR | Float (0-1) | 5 anos |
| Timestamp UTC | ISO 8601 | 5 anos |
| Portico, carril, velocidad | Struct | 5 anos |
| UUID del transito | UUID v4 | 5 anos |
| Resultado de consulta RUNT | JSON | 5 anos |

---

## 12. Seguridad Operacional

### 12.1 Control de Acceso (RBAC)

| Rol | Permisos | Alcance |
|-----|----------|---------|
| **cliente** | Ver historial, pagar, gestionar vehiculos y metodos de pago, radicar PQR | Solo sus datos |
| **operador** | Monitoreo en vivo, transacciones de su portico, infracciones, reportes basicos | 1 portico asignado |
| **supervisor** | Todo lo de operador + conciliacion, aprobacion de tarifas, gestion de infracciones | Multiple porticos |
| **autoridad** | Dashboard de solo lectura para Policvia de Carreteras, ANI, INVIAS | Solo lectura, todos los porticos |
| **superadmin** | Acceso total: integraciones, usuarios staff, parametros globales, auditoria | Toda la plataforma |

### 12.2 Autenticacion y 2FA

| Accion | Requiere 2FA |
|--------|--------------|
| Login de operador/superadmin | SI (obligatorio) |
| Login de cliente | NO (opcional) |
| Cambio de placa o metodo de pago | SI |
| Cambio de contraseña | SI |
| Acceso a reportes financieros | SI |
| Aprobacion de tarifas | SI |

### 12.3 Encriptacion

| Dato | En reposo | En transito |
|------|-----------|-------------|
| Datos personales (Ley 1581) | AES-256 | TLS 1.3 |
| Medios de pago | Tokenizados (PCI-DSS Nivel 1) | TLS 1.3 |
| Contrasenas | Argon2id | TLS 1.3 |
| Imagenes de placas | AES-256 | TLS 1.3 |
| Comunicacion Jetson ↔ Backend | API Key + HMAC | HTTPS |
| Comunicacion Backend ↔ DIAN | Certificado digital | SOAP/REST + TLS |

---

## 13. Plan de Contingencia y Continuidad del Negocio

### 13.1 Escenarios de Continuidad

| Escenario | Probabilidad | Impacto | Plan de contingencia | RTO |
|-----------|-------------|---------|----------------------|-----|
| Caida del backend (cloud) | Media | Alto | Failover automatico a instancia secundaria. Jetson opera offline 4h. | 30 min |
| Caida del portico (Jetson) | Media | Medio | Portico alterno toma el trafico. Transitos en buffer se procesan al recuperar. | 2h |
| Caida de pasarela de pagos | Alta | Medio | Switch automatico a pasarela alternativa. Pago posterior como fallback. | 5 min |
| Caida de servicio DIAN (DEE) | Media | Alto | Generacion de DEEs offline. Cola de reintento cada 30 min. Max 48h. | N/A |
| Ataque DDoS | Baja | Alto | Cloudflare/WAF. Rate limiting por IP. Proteccion de endpoints criticos. | 15 min |
| Brecha de datos (Ley 1581) | Baja | Muy Alto | Plan de notificacion a SIC en 72h. Contencion inmediata. Auditoria forense. | Inmediato |
| Desastre natural (portico fisico) | Muy Baja | Muy Alto | Redireccion a portico alterno. Poliza de seguros. Reconstruccion. | 72h |

### 13.2 Backups y Recuperacion

| Componente | Frecuencia de backup | Retencion | RPO | RTO |
|-----------|---------------------|-----------|-----|-----|
| Base de datos PostgreSQL | Cada 6 horas | 30 dias | 6 horas | 1 hora |
| Imagenes de placas (S3/Blob) | Continuo (replicacion) | 6 meses | 0 | 15 min |
| Logs de auditoria | Continuo (replicacion) | 5 anos | 0 | 15 min |
| Configuracion de Jetson (por portico) | Semanal | 4 semanas | 1 semana | 4 horas |
| Codigo fuente (Git) | Continuo (push) | Ilimitado | 0 | 15 min |

---

## 14. Glosario Operacional

| Termino | Definicion |
|---------|-----------|
| **Transito** | Evento de un vehiculo pasando por un portico. Puede resultar en cobro, pago posterior o infraccion. |
| **DEE** | Documento Electronico Equivalente. Soporte fiscal obligatorio por cada peaje pagado. |
| **Deduplicacion** | Proceso que evita cobrar dos veces el mismo transito dentro de una ventana de 30 segundos. |
| **Modo offline** | Estado en el que la Jetson opera sin conexion al backend, almacenando transitos localmente. |
| **Conciliacion** | Proceso de cruzar transacciones internas contra reportes de pasarelas e intermediarios. |
| **Infraccion** | Registro de un vehiculo que transito sin medio de pago valido, reportado al SIMIT. |
| **Pago posterior** | Ventana de 72 horas para que un usuario pague un transito pendiente antes de que se convierta en infraccion. |
| **Health check** | Reporte periodico del estado del hardware (Jetson, camaras, RFID) enviado al backend. |
| **Buffer offline** | Almacenamiento local en la Jetson (SQLite) para transitos cuando no hay conexion al backend. |
| **Reversion** | Devolucion automatica de un cobro dentro de las 24 horas si se detecta error de reconocimiento. |

---

*Concepto operacional basado en los requerimientos del proyecto, arquitectura Edge-to-Cloud, normativas colombianas (IP/REV, DIAN, Ley 1581, SIMIT) y mejores practicas de operacion de sistemas criticos de peaje.*