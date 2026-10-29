# Reglas de Negocio — Fuente Única de Verdad

> Versión 1.1 · Octubre 2026 · Consolidado de `requerimientos_peaje_free_flow_v2.md`, `concepto_operacional.md`, `arquitectura_capas.md` y `rules/CLASIFICACION_OFICIAL_COLOMBIA.md`.

Este documento manda sobre el código. Si el código y esta regla no coinciden, el código está mal (o la regla se cambia aquí primero, con fecha y motivo en el control de versiones).

Cada regla tiene un ID estable (`RN-xx`). Cítalo en commits, PRs y comentarios de código cuando implementes o corrijas una regla.

La columna **Estado en código** refleja la rama `fix/reglas-negocio-seguridad` (2026-10-27). El historial de hallazgos está en [`diagnostico_2026-10.md`](diagnostico_2026-10.md). Las reglas puras viven en `1. backend/FreeFlow.Domain` y se prueban en `1. backend/tests/FreeFlow.Domain.Tests`.

- ✅ cumple · ⚠️ parcial · ❌ no cumple · ⛔ no existe

---

## 1. Vocabulario del dominio

| Término | Significado en este sistema |
|---|---|
| **Pórtico** | Punto físico de cobro (cámaras + antena RFID + Jetson). Se identifica con `porticoId`. Pertenece a un **peaje**. |
| **Tránsito** | Un vehículo pasando por un pórtico. Es la unidad de cobro: **un vehículo + un pórtico + una pasada = un tránsito**. |
| **Lectura** | Una detección cruda (una placa leída por OCR o un EPC leído por la antena). Varias lecturas se funden en un solo tránsito. |
| **Cuenta** | Lo que tiene un cliente para pagar: saldo prepago y tarjeta tokenizada. |
| **Tarifa** | Valor en pesos colombianos por categoría, con vigencia y opcionalmente por pórtico. |
| **Pendiente** | Tránsito sin cobro exitoso, dentro de la ventana de pago posterior (72 h). |
| **Infracción** | Tránsito que venció la ventana de pago posterior sin pagarse. |
| **Exento** | Tránsito de una categoría con tarifa $0 (motos, oficiales, diplomáticos). Se registra, no se cobra. |
| **Modo simulación** | Configuración de pruebas (`Simulacion:Habilitada`). Ver §4. |

## 2. Estados

### 2.1 Tránsito

```
             ┌──────────── exento (tarifa $0)
             │
 recibido ───┼──────────── cobrado ───────── revertido (error de lectura / PQR)
             │                ▲
             └── pendiente ───┤ (saldo o tarjeta, automático o manual, dentro de 72 h)
                    │
                    └── 72 h + débito fallido (o sin cuenta) ──► infraccion
```

| Estado | Visible al cliente | Terminal |
|---|---|---|
| `cobrado` | Sí, con medio usado (`saldo` / `tarjeta`) | No (puede pasar a `revertido`) |
| `exento` | Sí | Sí |
| `pendiente` | Sí, con fecha de vencimiento (`venceEn`) | No |
| `infraccion` | Sí | No (la infracción sigue su propia máquina de estados) |
| `revertido` | Sí | Sí |

Los estados internos de procesamiento no se guardan en la tabla de tránsitos. Una lectura repetida se responde con `duplicado: true` y no se emite al feed en vivo.

### 2.2 Infracción

```
pendiente ──► notificada ──► reportada_simit
    │              │                │
    ├──────────────┴────────────────┴──► apelada ──► pendiente (apelación rechazada)
    │                                       │
    └───────────────────────────────────────┴──► pagada | anulada  (terminales)
```

---

## 3. Reglas

### 3.1 Identificación y flujo de cobro

| ID | Regla | Fuente | Estado en código |
|---|---|---|---|
| **RN-01** | Orden de identificación: (1) placa leída por LPR con vehículo activo registrado → cobrar; (2) si no, TAG RFID registrado → cobrar; (3) si no hay medio de pago válido → `pendiente` con vencimiento a 72 h; (4) si vence sin pago → `infraccion`. **Una placa o un TAG no registrados no son infracción inmediata.** | RF-003, RF-020, RF-022 | ✅ |
| **RN-02** | Un tránsito se deduplica por **vehículo** (placa o TAG) + pórtico dentro de una ventana de 30 s, configurable (`Transitos:VentanaDeduplicacionSegundos`). Nunca se deduplica solo por pórtico: dos vehículos distintos en el mismo pórtico son dos tránsitos. | RF-019, RNF-013 | ✅ |
| **RN-03** | Idempotencia: cada tránsito trae un `transitoId` (UUID) generado **en el edge**. El backend no procesa dos veces el mismo `transitoId` (índice único en BD). | RNF-014 | ⚠️ Backend listo; los mensajes MQTT del edge todavía no traen `transitoId` |
| **RN-04** | La deduplicación funciona con varias instancias del backend: índice único de `transito_id` y consulta en BD por vehículo + pórtico + ventana. La memoria es solo un primer filtro. | RNF-007, concepto §3.2 | ✅ (requiere la migración SQL) |
| **RN-05** | La hora del tránsito es la hora de captura en el edge (UTC), no la de recepción. Los tránsitos que llegan tarde (buffer offline) conservan su hora original. | Concepto §7.1 | ⚠️ El backend usa la hora del edge si llega; el MQTT de cámara aún no la envía |
| **RN-06** | Si llegan lectura LPR y lectura TAG del mismo vehículo, se funden en **un** tránsito con `origen = camara+rfid`. **La placa tiene prioridad (RN-01):** cuando la antena lee un TAG, el edge espera hasta 40 s (`RFID_ESPERA_PLACA_SEG`) antes de enviarlo, con su hora de lectura original; si en ese lapso la cámara leyó la placa del mismo vehículo, el TAG se funde con ese tránsito y no se cobra de nuevo; si no, se cobra por el TAG. El backend une placa y TAG del mismo vehículo + pórtico si sus horas de lectura difieren menos de 45 s (`Transitos:EsperaPlacaTagSegundos`: los 40 s de espera + 5 s de margen por el procesamiento de la cámara); dos lecturas del mismo sensor siguen usando la ventana de RN-02. | Arquitectura capa 1 #6 (decisión 2026-10-28) | ✅ |

### 3.2 Categorías y tarifas

| ID | Regla | Fuente | Estado en código |
|---|---|---|---|
| **RN-07** | Catálogo de categorías: `MOTO` (exenta), `I` a `V` y especiales `IE_*` (`IE_GRUA`, `IE_REMOLQUE`, `IE_CARGA_PESADA`, `IE_EXTRA_DIM`, `IE_RUTA_ESP`, `IE_ESCOLAR`, `IE_OFICIAL`, `IE_DIPLOMATICO`). Un solo catálogo: `FreeFlow.Domain.Tarifas.Categorias`, expuesto en `GET /api/categorias`. Se adoptó la clasificación ANI de `rules/CLASIFICACION_OFICIAL_COLOMBIA.md` sobre el I–VII del documento de requerimientos. | rules/CLASIFICACION | ✅ |
| **RN-08** | Criterio I vs II: llanta trasera sencilla (I) o doble (II). III–V por número de ejes (3–4, 5, 6+). | rules/CLASIFICACION | ⚠️ Documentado, no validado |
| **RN-09** | Para cobrar se usa la categoría del vehículo registrado. La categoría estimada por la cámara solo se usa cuando no hay vehículo registrado, se marca `categoriaEstimada = true` y los tipos visuales ("Carro", "Bus") se traducen a código tarifario. | rules/CORRECCION | ✅ |
| **RN-10** | El cliente no se asigna una categoría exenta: `MOTO`, `IE_OFICIAL` e `IE_DIPLOMATICO` quedan "por verificar" y se cobran como `I` hasta que un operador las confirme. `MOTO` exige placa de moto y una placa de moto solo puede ser `MOTO`. Sin vehículo registrado, solo una placa de moto da exención; una estimación exenta de la cámara se cobra como `I`. | RF-017, 3.2 | ✅ |
| **RN-11** | La tarifa aplicada es la vigente **en la fecha del tránsito**, para ese pórtico; si no existe tarifa del pórtico se usa la general. Si no hay ninguna tarifa vigente, el tránsito no se cobra con un valor inventado: queda `pendiente` con monto 0 y se registra una alerta. | RF-010, RF-015 | ✅ |
| **RN-12** | Categorías exentas generan tránsito en estado `exento`, monto $0, sin llamar a la pasarela. | Ley 769/2002 | ✅ |
| **RN-13** | Crear o cambiar una tarifa exige rol `supervisor` o superior, aprobación por niveles y log de auditoría. Ajuste IPC anual cada enero. | RF-010, 3.6 | ⚠️ Rol exigido; sin aprobación por niveles ni auditoría |

### 3.3 Pagos y cuenta

| ID | Regla | Fuente | Estado en código |
|---|---|---|---|
| **RN-14** | Todo monto se maneja en pesos colombianos (COP) enteros. El valor cobrado a la pasarela es exactamente la tarifa, en COP (Stripe: unidad menor = pesos × 100). | RF-005, conciliación §9 | ✅ |
| **RN-15** | El cobro es idempotente: el débito de saldo usa la referencia `transito:{transitoId}` (única) y el cargo a tarjeta una clave de idempotencia derivada del `transitoId`. | RNF-014 | ✅ |
| **RN-16** | Orden de cobro: **saldo prepago primero, tarjeta de respaldo**. Si ambos fallan, el tránsito queda `pendiente`. | 3.3, RF-007 (decisión 2026-10-27) | ✅ |
| **RN-17** | El saldo prepago solo aumenta con una recarga pagada. El débito es atómico y el saldo nunca queda negativo. Excepción: en modo simulación existen la recarga sin pago y el saldo de bienvenida de $50.000. | 3.3, RF-005 | ⚠️ Débito atómico ✅; recarga pagada ⛔ (solo existe la simulada) |
| **RN-18** | Pago posterior: un tránsito `pendiente` puede pagarse durante 72 h (`Transitos:PlazoPagoPosteriorHoras`). Al vencer, un proceso programado intenta el débito automático; si falla o no hay cuenta, pasa a `infraccion`. | RF-020, RF-021, RF-022 | ✅ (cada 15 min, `Transitos:MinutosEntreVencimientos`) |
| **RN-19** | El cobro de un pendiente es seguro ante doble clic, reintentos o varias instancias: solo un proceso a la vez lo puede cobrar (reserva en BD). | RNF-014 | ✅ |
| **RN-20** | Cada cobro exitoso genera **un** comprobante (DEE ante la DIAN) y **una** notificación al cliente. | RF-006 | ⚠️ Un solo correo ✅; DEE ⛔ |
| **RN-21** | Reversa automática dentro de 24 h si se detecta error de reconocimiento. Reversa por PQR dentro de 5 días hábiles. | 3.3, Ley 1480 | ⛔ |

### 3.4 Vehículos y clientes

| ID | Regla | Fuente | Estado en código |
|---|---|---|---|
| **RN-22** | Formatos de placa válidos: particular `ABC123`, moto `ABC12D`. Se normalizan a mayúsculas sin espacios ni guiones. | 3.1 | ✅ |
| **RN-23** | Una placa activa pertenece a una sola cuenta en todo el sistema. | RF-004 | ✅ (validación + índice único parcial) |
| **RN-24** | Límite de placas: 5 para persona natural, 500 para empresa (NIT). | 3.2, RF-013 | ⚠️ Límite fijo de 5 |
| **RN-25** | Un TAG RFID está asociado a un solo vehículo activo en todo el sistema. | 3.4 | ✅ |
| **RN-26** | Registro: consentimiento de tratamiento de datos (Ley 1581) antes de crear la cuenta; verificación RUNT de la placa (vigente, no robada). | RF-004, RF-017 | ⚠️ Sin RUNT |

### 3.5 Infracciones

| ID | Regla | Fuente | Estado en código |
|---|---|---|---|
| **RN-27** | La infracción nace solo por vencimiento de la ventana de 72 h (RN-18). Guarda evidencia inmutable: imagen, recorte de placa, confianza OCR, hora, pórtico, carril, categoría. | 3.5, concepto §11 | ⚠️ Nace por vencimiento ✅; evidencia incompleta |
| **RN-28** | Estados de infracción según §2.2. Solo se avanza por transiciones válidas (el backend responde 409 si no). Descuento del 50 % si se paga en los primeros 5 días hábiles. | 3.5 | ⚠️ Máquina de estados ✅; descuento ⛔ |
| **RN-29** | Cambiar el estado de una infracción exige rol `operador`, `supervisor` o administración. `autoridad` solo lee. | 3.5, 12.1 | ✅ |

### 3.6 Roles y seguridad

| ID | Regla | Fuente | Estado en código |
|---|---|---|---|
| **RN-30** | Roles: `cliente`, `operador`, `supervisor`, `autoridad` (solo lectura), `superadmin`. En la BD hoy existen `CLIENTE`, `OPERADOR`, `SYSADMIN` y `ADMIN`; los dos últimos equivalen a `superadmin`. | 3.7, concepto §12.1 | ⚠️ El backend acepta todos; faltan `SUPERVISOR` y `AUTORIDAD` en la tabla `roles` y en la UI |
| **RN-31** | El rol solo lo asigna un administrador. El autorregistro siempre crea `cliente`. | 12.1 | ✅ |
| **RN-32** | La autorización se aplica en el backend con políticas que leen el rol de la BD (`Staff`, `GestionOperativa`, `GestionTarifas`, `Administracion`). El frontend solo oculta navegación. | Arquitectura capa 3 | ✅ |
| **RN-33** | Un `operador` solo ve y gestiona los tránsitos, infracciones y tarifas de su pórtico asignado. | 12.1 | ⛔ |
| **RN-34** | El edge se autentica ante el backend con la cabecera `X-Portico-Key` (o certificado MQTT). Ningún endpoint de ingesta es anónimo fuera del modo simulación. | 12.3 | ⚠️ Implementado; el modo simulación está activo por defecto |
| **RN-35** | Los datos de un cliente solo los ve ese cliente y el staff. El hub en tiempo real exige JWT y rol de staff. | Ley 1581 | ✅ |
| **RN-36** | Logs de auditoría inmutables para acciones de staff y eventos financieros, retenidos 5 años. | RNF-009 | ⛔ |

### 3.7 Datos y retención

| ID | Regla | Fuente | Estado en código |
|---|---|---|---|
| **RN-37** | Imágenes de placas: borrar a los 6 meses. Registros financieros: 5 años. Datos de tarjeta: nunca se guardan (solo tokens de la pasarela). | RNF-006, 8.1 | ⚠️ Tokens sí; retención no |
| **RN-38** | El edge opera hasta 4 h sin conexión con buffer local y sincroniza en orden FIFO. | RNF-008 | ✅ Edge del pórtico (`portico/envios.py`): cola en disco, reenvío en orden y 4xx a `envios/rechazados`. Sin límite de 4 h: guarda mientras haya disco |

---

## 4. Parámetros configurables (no van en código)

| Parámetro | Valor por defecto | Clave de configuración (backend) |
|---|---|---|
| Ventana de deduplicación | 30 s | `Transitos:VentanaDeduplicacionSegundos` |
| Ventana de pago posterior | 72 h | `Transitos:PlazoPagoPosteriorHoras` |
| Frecuencia del vencimiento de pendientes | 15 min | `Transitos:MinutosEntreVencimientos` |
| Modo simulación | `true` | `Simulacion:Habilitada` |
| Clave de los pórticos | — | `Porticos:ApiKey` |
| Umbral de confianza OCR para confiar en la placa | 0,97 (alerta < 0,85) | pendiente (`/sysadmin/parametros`) |
| Umbral de alerta de saldo prepago | 2 tarifas promedio | pendiente |
| Límite de placas por cuenta | 5 natural / 500 empresa | pendiente (hoy fijo en 5) |

### Modo simulación

Decisión del 2026-10-27: las pruebas necesitan simular pagos y tránsitos rápido. Con `Simulacion:Habilitada=true`:

- `POST /api/cuenta/recargar` suma saldo sin cobrar nada.
- Cada cuenta nueva recibe $50.000 de saldo de bienvenida.
- `POST /api/transitos`, `/api/transitos/rfid` y `/api/detecciones` aceptan peticiones sin `X-Portico-Key`.

En producción va en `false`. El backend lo anuncia con una advertencia al arrancar.

---

## 5. Control de versiones

| Versión | Fecha | Descripción |
|---|---|---|
| 1.0 | 2026-10-27 | Consolidación inicial desde la documentación existente y contraste con el código. |
| 1.1 | 2026-10-27 | Decisiones: saldo primero y tarjeta de respaldo, verificación de categorías exentas, modo simulación, estado `apelada`. Estados actualizados tras la rama `fix/reglas-negocio-seguridad`. |
| 1.2 | 2026-10-28 | RN-06: la placa tiene prioridad sobre el TAG; el TAG espera 40 s a la placa antes de cobrarse. |
