# DOCUMENTO DE REQUERIMIENTOS

## Plataforma de Peaje de Flujo Libre Inteligente

### Sistema de Cobro por Reconocimiento de Placas + TAG Electrónico

> Versión 1.1 · Abril 2026 · Colombia · Compatible con IP/REV (Colpass) · ANI / INVÍAS

---

## 1. Introducción y contexto

Este documento define los requerimientos funcionales, no funcionales y el marco normativo aplicable para una **Plataforma de Peaje de Flujo Libre Inteligente** en Colombia. El sistema permite a los vehículos transitar sin detenerse: el cobro se realiza automáticamente mediante **reconocimiento de placas (LPR/ANPR)** como método principal, y mediante **TAG electrónico** (GoPass, FacilPass, FlyPass, Copiloto) como método de respaldo, en cumplimiento del Sistema de Interoperabilidad IP/REV del Ministerio de Transporte.

### 1.1 Antecedentes del ecosistema colombiano

Colombia cuenta con más de 185 estaciones de peaje administradas por ANI (119) e INVÍAS (31), siendo el país con mayor densidad de peajes en América Latina. Desde febrero de 2022, el Ministerio de Transporte implementó el Sistema de Interoperabilidad de Peajes con Recaudo Electrónico Vehicular (IP/REV), con cuatro intermediarios habilitados:

- **GoPass** – más de 650.000 vehículos inscritos a abril de 2025. Presente en 102 peajes.
- **FacilPass** – operador habilitado bajo IP/REV.
- **FlyPass** – mayor cobertura de app móvil y funcionalidades modernas.
- **Copiloto** – cuarto intermediario habilitado por Ministerio de Transporte.

Desde octubre de 2024, cada transacción de peaje debe generar un **Documento Electrónico Equivalente (DEE)** conforme a las Resoluciones DIAN 000165/2023 y 0008/2024.

### 1.2 Objetivo de la plataforma

Desarrollar un sistema de peaje de flujo libre (free flow) que elimine barreras físicas y permita el cobro 100% electrónico, con dos capas de identificación vehicular:

- **Capa 1 – LPR (License Plate Recognition):** reconocimiento automático de matrícula mediante cámaras OCR de alta velocidad. El usuario se registra previamente en la plataforma asociando su placa y un medio de pago.
- **Capa 2 – TAG RFID:** lectura del dispositivo electrónico adherido al parabrisas (GoPass, FacilPass, FlyPass o Copiloto) como fallback cuando la cámara no logra reconocer la placa.
- **Capa 3 – Infracción:** si ninguna capa logra identificar un medio de pago válido, se genera un registro de infracción con evidencia fotográfica y se reporta al SIMIT.

---

## 2. Flujo de cobro en tiempo real

El siguiente flujo describe el proceso completo desde que el vehículo entra al rango de detección del pórtico hasta que se confirma la transacción:

| Paso | Acción del sistema | Tiempo máx. |
|------|-------------------|-------------|
| 1 | El vehículo entra al rango de detección del pórtico (≥ 30 m de distancia). Los sensores de presencia activan las cámaras LPR. | Inmediato |
| 2 | La cámara captura imagen frontal y trasera de la placa. El motor OCR procesa los caracteres alfanuméricos de la matrícula colombiana. | < 100 ms |
| 3 | El sistema consulta la base de datos de usuarios registrados para verificar si la placa tiene cuenta activa con saldo/método de pago suficiente. | < 200 ms |
| 4a | **[Ruta exitosa]** La placa está registrada: se debita automáticamente el valor del peaje según categoría vehicular. Se genera el DEE. | < 300 ms |
| 4b | **[Ruta fallback]** La placa no se reconoce o no está registrada: se activa la lectura del TAG RFID. El lector RFID identifica el intermediario (GoPass, FacilPass, FlyPass o Copiloto) y cobra vía IP/REV. | < 400 ms |
| 4c | **[Ruta infracción]** Ningún método de pago detectado: se registra la infracción con imagen, timestamp y peaje. Se notifica al propietario registrado en RUNT. | < 500 ms |
| 5 | El sistema envía confirmación de transacción al usuario vía notificación push/SMS y actualiza el historial de tránsitos. | < 2 s |

---

## 3. Módulos del sistema

### 3.1 Motor LPR / OCR

Núcleo tecnológico de la plataforma. Gestiona la captura y reconocimiento de placas vehiculares en tiempo real.

- Cámaras con velocidad de obturación mínima 1/5.000 s para captura de placas a velocidades de hasta 130 km/h.
- Resolución mínima de 2 MP por carril, con cobertura frontal y trasera simultánea.
- Iluminación infrarroja activa (850 nm) para operación nocturna sin deslumbramiento al conductor.
- Motor OCR entrenado para el formato de placas colombianas (3 letras + 3 dígitos) y placas especiales de motos.
- Procesamiento edge en el pórtico (computación local) para operar hasta 4 horas sin conexión al datacenter central.

### 3.2 Portal web y app móvil de usuarios

Interfaz principal para el registro y autogestión de los conductores.

- Registro en máximo 5 pasos con verificación de placa en tiempo real contra el RUNT.
- Soporte de múltiples placas por cuenta: hasta 5 para persona natural, hasta 500 para empresa.
- Autenticación de dos factores (2FA) obligatoria para cambios sensibles (placa, método de pago).
- Historial de tránsitos de los últimos 24 meses, descargable en PDF y CSV.
- App nativa para iOS (versión 15+) y Android (versión 10+), con notificaciones push en tiempo real.
- Widget de saldo para pantalla de inicio (iOS/Android).

### 3.3 Motor de pagos

Procesa los débitos automáticos y gestiona los medios de pago registrados.

- Integración con pasarelas certificadas por la Superfinanciera: PSE, Wompi, Kushki o equivalente.
- Medios de pago aceptados: tarjeta débito/crédito, PSE, Nequi, Daviplata y saldo prepago en cuenta.
- Débito automático al método principal; reintento al método de respaldo si el primero falla.
- Generación de Documento Electrónico Equivalente (DEE) firmado digitalmente en tiempo real, conforme a Resoluciones DIAN.
- Alertas automáticas cuando el saldo prepago caiga por debajo del umbral configurable (por defecto: 2 tarifas promedio).
- Reversa de cobro automática dentro de 24 horas si se detecta error de reconocimiento.

### 3.4 Módulo de interoperabilidad TAG (IP/REV)

Integración con el sistema Colpass del Ministerio de Transporte y los cuatro intermediarios habilitados.

- Integración mediante la Oferta Básica de Interoperabilidad (OBIP) con GoPass, FacilPass, FlyPass y Copiloto.
- Lectura del TAG RFID completada en <= 100 ms al paso por debajo del pórtico.
- Conciliación de transacciones TAG con cada intermediario en ciclos máximos de 24 horas.
- Identificación y escalamiento automático de TAGs inválidos, expirados o con saldo insuficiente al flujo de infracción.

### 3.5 Gestión de infracciones

Módulo para el manejo de vehículos que transitan sin medio de pago válido.

- Registro automático de infracción con imagen de placa, timestamp, peaje y categoría vehicular.
- Envío automático al SIMIT para bloqueo de trámites vehiculares del infractor.
- Notificación al propietario registrado en RUNT vía correo certificado electrónico en máximo 48 horas.
- Canal de pago de la multa en la plataforma con descuento del 50% si se paga en los primeros 5 días hábiles.
- Dashboard para autoridades (Policía de Carreteras, ANI) con acceso controlado por roles.

### 3.6 Back-office del operador

Herramientas de administración, monitoreo y reportería para el operador del peaje y las entidades reguladoras.

- Dashboard en tiempo real del estado de pórticos: cámaras activas, transacciones por hora, errores LPR.
- Reportes financieros diarios, semanales y mensuales exportables a Excel/PDF para conciliación con ANI/INVÍAS.
- Configuración de tarifas por categoría vehicular (I a VII) con fecha de vigencia y aprobación por niveles de rol.
- Alertas de mantenimiento predictivo basadas en métricas de rendimiento de cámaras y lectores RFID.
- Gestión de flota empresarial: NIT, múltiples placas y facturación consolidada mensual.

### 3.7 Seguridad y protección de datos personales

Cumplimiento integral de la Ley 1581 de 2012 y estándares de ciberseguridad.

- Política de tratamiento de datos personales publicada, con consentimiento explícito requerido antes del registro.
- Control de acceso basado en roles (RBAC): usuario, operador, supervisor, autoridad, administrador.
- Cifrado AES-256 en reposo y TLS 1.3 en tránsito para todos los datos personales.
- Canal de Habeas Data habilitado: consulta, corrección y supresión en plazos de Ley 1581.
- Retención máxima de imágenes de placas: 6 meses, con eliminación automática documentada.
- Pruebas de penetración (pentesting) anuales por tercero certificado.

---

## 4. Requerimientos funcionales

| ID | Descripción del requerimiento | Módulo | Prioridad |
|----|-------------------------------|--------|-----------|
| RF-001 | El sistema debe capturar la imagen de la placa de todo vehículo que transite por el pórtico a velocidades de hasta 130 km/h, con tasa de precisión de reconocimiento >= 97%. | Motor LPR | Alta |
| RF-002 | El motor LPR debe consultar la base de datos de usuarios registrados en <= 300 ms para determinar si la placa tiene cuenta activa con saldo suficiente. | Motor LPR | Alta |
| RF-003 | Si el reconocimiento LPR falla o la placa no está registrada, el sistema debe leer el TAG RFID (GoPass, FacilPass, FlyPass, Copiloto) dentro de la misma ventana de tiempo del tránsito. | Interoperabilidad | Alta |
| RF-004 | El usuario debe poder registrarse mediante web o app móvil, asociando al menos una placa verificada en RUNT y un medio de pago válido. | Portal usuario | Alta |
| RF-005 | El sistema debe aceptar como medios de pago: tarjeta débito/crédito, PSE, Nequi, Daviplata y saldo prepago en cuenta de la plataforma. | Motor de pagos | Alta |
| RF-006 | Cada transacción debe generar un Documento Electrónico Equivalente (DEE) conforme a Resoluciones DIAN 000165/2023 y 0008/2024, firmado digitalmente en tiempo real. | Motor de pagos | Alta |
| RF-007 | Cuando el saldo caiga por debajo del mínimo, el sistema debe intentar débito automático al método registrado y notificar al usuario vía push, SMS o correo. | Motor de pagos | Media |
| RF-008 | El sistema debe generar registro de infracción con evidencia fotográfica y hora exacta para vehículos sin medio de pago válido, integrándolo con el SIMIT. | Infracciones | Alta |
| RF-009 | El portal debe mostrar historial completo de tránsitos con opción de exportar a PDF y reclamar discrepancias. | Portal usuario | Media |
| RF-010 | El operador debe poder configurar tarifas diferenciadas por categoría vehicular (I a VII) según resoluciones vigentes del Ministerio de Transporte con ajuste IPC anual. | Back-office | Alta |
| RF-011 | La plataforma debe exponer APIs REST para integrarse con el sistema IP/REV (Colpass) del Ministerio de Transporte, permitiendo interoperabilidad con todos los intermediarios. | Interoperabilidad | Alta |
| RF-012 | El back-office debe ofrecer conciliación financiera automática diaria entre transacciones LPR, TAG y discrepancias, generando reportes para ANI/INVÍAS. | Back-office | Alta |
| RF-013 | La plataforma debe permitir gestión de flota para empresas con NIT, múltiples placas y facturación consolidada mensual. | Portal usuario | Media |
| RF-014 | Debe existir un módulo de PQR (Peticiones, Quejas y Reclamos) con respuesta garantizada en los tiempos del Estatuto del Consumidor (Ley 1480 de 2011). | Portal usuario | Media |
| RF-015 | El sistema debe soportar tarifas especiales (exenciones, descuentos locales) configurables por peaje, según resoluciones del Ministerio de Transporte. | Back-office | Media |
| RF-016 | Las cámaras LPR deben operar en condiciones adversas: lluvia, niebla, noche, luz solar directa, con activación automática de iluminación IR. | Motor LPR | Alta |
| RF-017 | El sistema debe integrarse con el RUNT para verificar en tiempo real que las placas registradas sean vigentes y no estén reportadas como robadas. | Portal usuario | Alta |
| RF-018 | El operador debe recibir alertas automáticas de mantenimiento cuando el rendimiento de una cámara o lector RFID caiga por debajo de umbrales definidos. | Back-office | Media |
| RF-019 | El sistema debe implementar una ventana de tiempo mínima de 30 segundos (configurable por operador) entre dos cobros al mismo vehículo en el mismo pórtico, para prevenir cobros duplicados por lecturas múltiples de la misma placa o TAG. | Motor LPR | Alta |
| RF-020 | La plataforma debe ofrecer un módulo de Pago Posterior Manual: cuando un tránsito queda sin cobrar (saldo insuficiente, fallo técnico o placa no registrada), el usuario puede ingresar al portal o app y pagar el valor pendiente dentro de las 72 horas siguientes, evitando la generación de una infracción formal. | Portal usuario | Alta |
| RF-021 | Los tránsitos pendientes de pago manual deben notificarse al usuario inmediatamente vía push, SMS y correo, indicando el valor adeudado, el peaje, la fecha y el enlace directo al módulo de pago. | Portal usuario | Alta |
| RF-022 | Si el usuario no realiza el pago posterior manual dentro del plazo de 72 horas, el sistema debe intentar un débito automático adicional al método de pago registrado antes de escalar a infracción. | Motor de pagos | Alta |

---

## 5. Requerimientos no funcionales

| ID | Atributo | Descripción | Métrica | Prioridad |
|----|----------|-------------|---------|-----------|
| RNF-001 | Rendimiento | El sistema debe soportar concurrencia de al menos 500 transacciones por segundo en hora pico (puentes festivos, fines de semana). | 500 TPS | Alta |
| RNF-002 | Latencia | El tiempo total desde captura de placa hasta confirmación de cobro debe ser <= 300 ms para la ruta LPR y <= 400 ms para la ruta TAG. | <= 400 ms | Alta |
| RNF-003 | Disponibilidad | El sistema debe mantener una disponibilidad del 99.9% anual (máximo 8.7 horas de downtime al año), con failover automático < 30 s. | 99.9% uptime | Alta |
| RNF-004 | Precisión LPR | La tasa de reconocimiento correcto de placas debe ser >= 97% en condiciones normales y >= 92% en condiciones adversas (lluvia intensa, contraluz). | >= 97% | Alta |
| RNF-005 | Seguridad de datos | Todos los datos personales deben cifrarse en reposo (AES-256) y en tránsito (TLS 1.3). Los medios de pago deben cumplir PCI-DSS nivel 1. | AES-256 / TLS 1.3 | Alta |
| RNF-006 | Retención de datos | Imágenes de placas: máximo 6 meses. Logs de transacciones financieras: mínimo 5 años por normativa tributaria colombiana. | 6 meses / 5 años | Alta |
| RNF-007 | Escalabilidad | Arquitectura cloud-native con autoescalado horizontal. Debe poder multiplicar capacidad x3 en menos de 5 minutos ante picos de demanda. | x3 en < 5 min | Alta |
| RNF-008 | Funcionamiento offline | El pórtico debe poder operar en modo local hasta 4 horas sin conexión al datacenter, con sincronización automática al recuperar conectividad. | 4 horas offline | Alta |
| RNF-009 | Auditoría | Todos los eventos del sistema deben producir logs de auditoría inmutables con quién, cuándo, qué acción y resultado, retenidos mínimo 5 años. | Logs inmutables | Alta |
| RNF-010 | Ciberseguridad | La plataforma debe cumplir el marco del CONPES 3995 de 2020 (Política Nacional de Seguridad Digital) con pentesting anual por tercero certificado. | CONPES 3995 | Alta |
| RNF-011 | App móvil offline | La app debe mostrar historial y saldo cacheados si no hay conectividad, con sincronización automática al recuperar señal. | Offline parcial | Media |
| RNF-012 | Usabilidad | El flujo de registro de un usuario nuevo (placa + medio de pago) debe completarse en <= 5 minutos con activación inmediata. | <= 5 minutos | Media |
| RNF-013 | Deduplicación de cobros | El sistema debe garantizar que un mismo vehículo no sea cobrado más de una vez por el mismo pórtico dentro de una ventana de 30 segundos (configurable), sin importar cuántas lecturas LPR o TAG se registren en ese lapso. | 1 cobro / 30 s | Alta |
| RNF-014 | Idempotencia de transacciones | Cada tránsito debe tener un identificador único (UUID de tránsito). El motor de pagos debe rechazar cualquier cobro duplicado sobre el mismo UUID, con log de auditoría del intento rechazado. | UUID único / tránsito | Alta |
| RNF-015 | Pago posterior manual | El módulo de pago posterior debe estar disponible 24/7. El tiempo máximo para que un tránsito pendiente aparezca en el portal o app del usuario es de 5 minutos tras el evento. | 5 min visibilidad | Alta |

---

## 6. Marco normativo colombiano

La plataforma debe diseñarse, desarrollarse y operarse en estricto cumplimiento del siguiente marco normativo:

| Norma | Descripción y aplicación |
|-------|--------------------------|
| **Resolución IP/REV No. 20213040035125 (2021)** | Sistema de Interoperabilidad de Peajes con Recaudo Electrónico Vehicular. Define condiciones técnicas del TAG RFID, la Oferta Básica de Interoperabilidad (OBIP) y las obligaciones de operadores e intermediarios (GoPass, FacilPass, FlyPass, Copiloto). Toda la integración TAG debe cumplir esta resolución. |
| **Resoluciones de tarifas ANI/INVÍAS (2024-2025)** | Incluye Resolución 20243040001135 (FOSEVI $500/vehículo), incrementos IPC 4.64% (agosto 2024) y Resolución 20253040017615 (2025). Las tarifas aplican a categorías I-VII y deben actualizarse automáticamente en la plataforma cada enero conforme al IPC. |
| **Resoluciones DIAN 000165/2023 y 0008/2024** | Establecen el Documento Electrónico Equivalente (DEE) como soporte obligatorio de pago de peajes desde octubre 2024. Toda transacción procesada por la plataforma debe generar un DEE válido ante la DIAN en tiempo real. |
| **Ley 1581 de 2012 – Protección de Datos Personales** | Régimen General de Habeas Data. Las imágenes de placas y datos del conductor son datos personales. Exige: consentimiento explícito, política de tratamiento publicada, registro ante la SIC, y atención de solicitudes de titulares en máximo 10 días hábiles (consultas) y 15 días (reclamos). |
| **Decreto 1377 de 2013** | Reglamenta la Ley 1581. Define avisos de privacidad, contratos de encargo de tratamiento (obligatorios con proveedores LPR y cloud) y responsabilidades en transferencia internacional de datos. |
| **Ley 1480 de 2011 – Estatuto del Consumidor** | Aplica al canal de PQR de la plataforma. Obliga a responder solicitudes en plazos definidos y garantizar reversión de pagos erróneos dentro de los 5 días hábiles siguientes al reclamo. |
| **Código Nacional de Tránsito – Ley 769 de 2002** | Base legal para la imposición de infracciones a quienes evadan el pago del peaje. Los registros del sistema LPR constituyen evidencia válida de infracción ante el SIMIT y las autoridades de tránsito. |
| **CONPES 3995 de 2020 – Seguridad Digital** | Marco nacional de ciberseguridad para infraestructura crítica (vías concesionadas). Define gestión de riesgos, respuesta a incidentes y requisitos mínimos de seguridad que deben cumplir los operadores de infraestructura nacional. |
| **Ley 527 de 1999 – Comercio Electrónico** | Otorga validez jurídica a los mensajes de datos, firmas electrónicas y documentos electrónicos. Sustenta la validez del DEE y de los contratos de registro suscritos electrónicamente por los usuarios. |

---

## 7. Integraciones externas requeridas

| Sistema | Propósito | Protocolo |
|---------|-----------|-----------|
| **RUNT** (Registro Único Nacional de Tránsito) | Verificación de validez de placas y propiedad vehicular en el registro | API REST / Web Service |
| **SIMIT** (Sistema Integrado de Multas) | Reporte de infracciones y bloqueo de trámites vehiculares a infractores | API REST |
| **Colpass** (IP/REV – Min. Transporte) | Interoperabilidad con los 4 intermediarios TAG habilitados | API REST / OBIP |
| **DIAN** – Facturación Electrónica | Generación y validación del Documento Electrónico Equivalente (DEE) | Web Service SOAP/REST |
| **Pasarela de pagos** (PSE / Wompi / Kushki) | Débito automático a tarjetas, PSE y billeteras digitales | API REST / PCI-DSS |
| **Nequi / Daviplata** | Medios de pago alternativos vía billetera digital | API REST OAuth 2.0 |
| **SMS / Push / Email** | Notificaciones de tránsitos, alertas de saldo e infracciones | API Twilio / Firebase |

---

## 8. Glosario

| Término | Definición |
|---------|------------|
| **ANI** | Agencia Nacional de Infraestructura. Administra 119 estaciones de peaje en Colombia. |
| **DEE** | Documento Electrónico Equivalente. Soporte fiscal obligatorio de pago de peajes desde octubre 2024, conforme a Resoluciones DIAN. |
| **GoPass** | Primer intermediario habilitado bajo IP/REV. Más de 650.000 vehículos inscritos a abril de 2025. |
| **INVÍAS** | Instituto Nacional de Vías. Administra 31 estaciones de peaje en Colombia. |
| **IP/REV** | Sistema de Interoperabilidad de Peajes con Recaudo Electrónico Vehicular del Ministerio de Transporte. |
| **LPR / ANPR** | License Plate Recognition / Automatic Number Plate Recognition. Tecnología de reconocimiento automático de matrículas vehiculares mediante cámaras OCR. |
| **OBIP** | Oferta Básica de Interoperabilidad. Condiciones técnicas mínimas que rigen la relación entre operadores e intermediarios en el sistema IP/REV. |
| **OCR** | Reconocimiento Óptico de Caracteres. Tecnología que convierte imágenes de texto en datos digitales procesables. |
| **RUNT** | Registro Único Nacional de Tránsito. Base de datos oficial de vehículos y conductores en Colombia. |
| **SIMIT** | Sistema Integrado de Información sobre Multas e Infracciones de Tránsito. |
| **SIC** | Superintendencia de Industria y Comercio. Autoridad de protección de datos personales en Colombia. |
| **TAG RFID** | Dispositivo electrónico (sticker con chip) que se adhiere al parabrisas del vehículo y se comunica con los lectores del peaje para el cobro automático. |

---

## 9. Control de versiones

| Versión | Fecha | Autor | Descripción |
|---------|-------|-------|-------------|
| v1.1 | Abril 2026 | Felipe Gonzalez | Versión inicial del documento de requerimientos. |
