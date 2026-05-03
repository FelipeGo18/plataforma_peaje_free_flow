# Modelo Financiero: Plataforma de Peaje Free-Flow Inteligente

> Basado en los agentes: **Financial Analyst**, **FP&A Analyst**, **Bookkeeper & Controller**, **Investment Researcher** y **Tax Strategist**

---

## 1. Resumen Ejecutivo

Plataforma de peaje de flujo libre (free-flow) para el mercado colombiano. El sistema permite cobro electrónico sin barreras usando reconocimiento de placas (LPR) como metodo principal, TAG RFID como respaldo, e infraccion automatica como ultimo recurso. Cumple con IP/REV (Colpass), DIAN (DEE), y Ley 1581 de proteccion de datos.

**Inversion inicial requerida**: COP $4,800M - COP $7,200M (USD $1.1M - $1.7M aprox)
**Break-even proyectado**: Mes 18-24
**IRR estimada (base case)**: 28-35%
**Payback period**: 2.5 - 3.5 anos

---

## 2. Supuestos Clave

### 2.1 Supuestos del Mercado

| Supuesto | Downside | Base | Upside | Fuente |
|----------|----------|------|--------|--------|
| Vehiculos/dia/portico (inicio) | 8,000 | 12,000 | 16,000 | Benchmark ANI |
| Crecimiento anual vehiculos | 3% | 5% | 7% | DANE - registro automotor |
| Porcentaje usuarios registrados (ano 1) | 15% | 25% | 35% | Benchmark GoPass |
| Porcentaje TAG RFID | 20% | 30% | 40% | IP/REV |
| Porcentaje infracciones | 12% | 8% | 5% | Estimado |
| Tarifa promedio por transito (COP) | $3,200 | $4,100 | $5,000 | Resolucion ANI 2025 |
| Inflation (IPC) anual | 6% | 4.64% | 3.5% | Banco de la Republica |

### 2.2 Supuestos de Inversion

| Concepto | Downside | Base | Upside |
|----------|----------|------|--------|
| Numero de porticos (ano 1) | 3 | 5 | 8 |
| Inversion por portico (hardware + instalacion) | COP $480M | COP $360M | COP $280M |
| Desarrollo de plataforma (software) | COP $1,800M | COP $1,200M | COP $900M |
| Infraestructura cloud (ano 1) | COP $480M | COP $360M | COP $240M |

---

## 3. Estructura de Ingresos

### 3.1 Fuentes de Ingreso

| Fuente | Descripcion | % del Ingreso (estimado) |
|--------|------------|--------------------------|
| **Cobro LPR directo** | Usuario registrado con placa + medio de pago. La plataforma retiene comision del 3-5% del valor del peaje. | 40% |
| **Transacciones TAG (IP/REV)** | Intermediacion con GoPass/FacilPass/FlyPass/Copiloto. Fee de procesamiento COP $50-150/transaccion. | 30% |
| **Infracciones** | Multa por evadir peaje. Revenue share con ANI/INVIAS. Ingreso por infraccion cobrada. | 15% |
| **Pago posterior (72h)** | Tramites pendientes pagados dentro de ventana. Fee de conveniencia COP $200-500. | 10% |
| **Servicios valor agregado** | Reportes para flotas empresariales, API para terceros, datos anonimizados de trafico. | 5% |

### 3.2 Modelo de Revenue por Portico (Base Case)

| Metrica | Ano 1 | Ano 2 | Ano 3 | Ano 4 | Ano 5 |
|---------|-------|-------|-------|-------|-------|
| Porticos activos | 5 | 8 | 12 | 15 | 18 |
| Transitos/dia (total) | 60,000 | 96,000 | 168,000 | 225,000 | 297,000 |
| Dias operativos/ano | 365 | 365 | 365 | 365 | 365 |
| Transitos ano (millones) | 21.9 | 35.0 | 61.3 | 82.1 | 108.4 |
| Ingreso promedio/transito (COP) | $380 | $420 | $460 | $490 | $520 |
| **Ingresos totales (COP millones)** | **$8,322** | **$14,716** | **$28,210** | **$40,244** | **$56,368** |

> **Nota**: Ingreso promedio/transito es el revenue mix ponderado entre comision LPR, fee TAG, infracciones y pago posterior.

---

## 4. Estado de Resultados Proyectado (COP millones)

### Escenario Base

| Concepto | Ano 1 | Ano 2 | Ano 3 | Ano 4 | Ano 5 |
|----------|-------|-------|-------|-------|-------|
| **Ingresos** | | | | | |
| Cobro LPR directo | 3,329 | 5,886 | 11,284 | 16,098 | 22,547 |
| Transacciones TAG | 2,497 | 4,415 | 8,463 | 12,073 | 16,910 |
| Infracciones | 1,248 | 2,207 | 4,232 | 6,037 | 8,455 |
| Pago posterior | 832 | 1,472 | 2,821 | 4,024 | 5,637 |
| Servicios valor agregado | 416 | 736 | 1,411 | 2,012 | 2,818 |
| **Ingreso Total** | **8,322** | **14,716** | **28,210** | **40,244** | **56,368** |
| | | | | | |
| **Costos Operativos** | | | | | |
| Costo por transito (cloud+proc) | 2,497 | 3,679 | 5,621 | 6,522 | 7,438 |
| Operacion porticos (personal) | 1,200 | 1,560 | 2,160 | 2,520 | 2,880 |
| Mantenimiento hardware | 680 | 1,088 | 1,632 | 2,040 | 2,448 |
| Pasarelas de pago (fees) | 458 | 809 | 1,550 | 2,213 | 3,100 |
| Interoperabilidad IP/REV | 250 | 400 | 600 | 750 | 900 |
| Licencias y software | 360 | 420 | 480 | 540 | 600 |
| **Total Costos Operativos** | **5,445** | **7,956** | **12,045** | **14,585** | **17,366** |
| | | | | | |
| **Margen Bruto** | **2,877** | **6,760** | **16,165** | **25,659** | **39,002** |
| **Margen Bruto %** | **34.6%** | **45.9%** | **57.3%** | **63.8%** | **69.1%** |
| | | | | | |
| **Gastos Operativos** | | | | | |
| Equipo tecnico (devs) | 1,800 | 2,100 | 2,400 | 2,520 | 2,640 |
| Equipo comercial/ventas | 600 | 900 | 1,200 | 1,440 | 1,680 |
| Gastos administrativos | 480 | 600 | 840 | 960 | 1,080 |
| Marketing y adquisicion usuarios | 800 | 1,200 | 1,800 | 2,000 | 2,200 |
| Legal y cumplimiento | 360 | 480 | 540 | 600 | 660 |
| **Total Gastos Operativos** | **4,040** | **5,280** | **6,780** | **7,520** | **8,260** |
| | | | | | |
| **EBITDA** | **(1,163)** | **1,480** | **9,385** | **18,139** | **30,742** |
| **Margen EBITDA %** | **-14.0%** | **10.1%** | **33.3%** | **45.1%** | **54.5%** |
| | | | | | |
| Depreciacion y amortizacion | 540 | 684 | 876 | 1,008 | 1,092 |
| **EBIT** | **(1,703)** | **796** | **8,509** | **17,131** | **29,650** |
| | | | | | | 
| Gastos financieros (deuda) | 360 | 312 | 264 | 216 | 168 |
| **Utilidad Antes de Impuestos** | **(2,063)** | **484** | **8,245** | **16,915** | **29,482** |
| Impuesto de renta (35%) | 0 | 0 | 2,886 | 5,920 | 10,319 |
| **Utilidad Neta** | **(2,063)** | **484** | **5,359** | **10,995** | **19,163** |

---

## 5. Flujo de Caja Proyectado (COP millones)

| Concepto | Ano 1 | Ano 2 | Ano 3 | Ano 4 | Ano 5 |
|----------|-------|-------|-------|-------|-------|
| Utilidad Neta | (2,063) | 484 | 5,359 | 10,995 | 19,163 |
| Depreciacion | 540 | 684 | 876 | 1,008 | 1,092 |
| Cambios en Capital de Trabajo | (720) | (480) | (960) | (720) | (480) |
| **Flujo Operativo** | **(2,243)** | **688** | **5,275** | **11,283** | **19,775** |
| | | | | | |
| Inversion en Porticos | (1,800) | (1,080) | (1,440) | (1,080) | (1,080) |
| Inversion en Software | (1,200) | (240) | (360) | (240) | (240) |
| Inversion Cloud/Infra | (360) | (120) | (180) | (120) | (120) |
| **Inversion Total** | **(3,360)** | **(1,440)** | **(1,980)** | **(1,440)** | **(1,440)** |
| | | | | | |
| **Flujo de Caja Libre (FCF)** | **(5,603)** | **(752)** | **3,295** | **9,843** | **18,335** |
| **FCF Acumulado** | **(5,603)** | **(6,355)** | **(3,060)** | **6,783** | **25,118** |

> **Break-even de flujo de caja**: Ano 4 (mes 36-42). Acumulado positivo desde ano 4.

---

## 6. Inversion Inicial Desglosada (COP millones)

| Rubro | Ano 1 | Comentario |
|-------|-------|------------|
| **Hardware por portico** | | |
| Nvidia Jetson Orin (x5) | 250 | 5 unidades a COP $50M c/u |
| Camaras LPR (x10) | 180 | 2 por carril (frontal + trasera), 5 porticos |
| Antenas UHF RFID Yanzeo | 75 | 1 por portico |
| Iluminacion IR + sensores presencia | 95 | Periphericos por portico |
| Instalacion civil (porticos) | 480 | Obra civil, electrica, fibra optica |
| **Subtotal Hardware** | **1,080** | |
| | | |
| **Software y Desarrollo** | | |
| Backend .NET (8 devs x 6 meses) | 720 | Equipo de desarrollo |
| Frontend React (4 devs x 6 meses) | 360 | Portal + back-office |
| LPR/OCR Engine (Python) | 240 | Motor de reconocimiento |
| Integraciones (DIAN, RUNT, SIMIT, IP/REV) | 360 | Conectores API |
| QA, DevOps, seguridad | 180 | Testing, CI/CD, pentesting |
| **Subtotal Software** | **1,860** | |
| | | |
| **Infraestructura Cloud** | | |
| Azure/AWS (computo, storage, DB) | 240 | Hosting ano 1 |
| MediaMTX + streaming | 60 | Servidores de video |
| Pasarelas de pago setup | 60 | Onboarding Wompi/PSE |
| **Subtotal Cloud** | **360** | |
| | | |
| **Gastos Pre-operativos** | | |
| Legal y regulatorio | 180 | Licencias, cumplimiento Ley 1581 |
| Marketing lanzamiento | 300 | Campana adquisicion usuarios |
| Contingencia (10%) | 378 | Imprevistos |
| **Subtotal Pre-operativo** | **858** | |
| | | |
| **INVERSION TOTAL ANO 1** | **COP $4,158M** | |
| **Inversion Total (5 anos)** | **COP $10,830M** | Incluye expansion de porticos |

---

## 7. Analisis de Escenarios

### Sensibilidad: Tasa de Registro de Usuarios

| % Usuarios Registrados | Ingreso Ano 3 | EBITDA Ano 3 | FCF Acumulado Ano 5 |
|------------------------|---------------|--------------|---------------------|
| 15% (downside) | COP $16,926M | COP $2,556M | COP $8,400M |
| **25% (base)** | **COP $28,210M** | **COP $9,385M** | **COP $25,118M** |
| 35% (upside) | COP $39,494M | COP $16,214M | COP $45,836M |

### Sensibilidad: Tarifa Promedio por Transito

| Tarifa COP | Ingreso Ano 3 | EBITDA Ano 3 | Break-even |
|------------|---------------|--------------|-------------|
| $3,200 (downside) | COP $19,620M | COP $4,866M | Ano 4 |
| **$4,100 (base)** | **COP $28,210M** | **COP $9,385M** | **Ano 4** |
| $5,000 (upside) | COP $34,400M | COP $13,904M | Ano 3 |

### Sensibilidad Cruzada

| | Transito -10% | Base | Transito +10% |
|---|---|---|---|
| **Tarifa -15%** | EBITDA Ano 3: COP $1,200M | EBITDA Ano 3: COP $5,900M | EBITDA Ano 3: COP $10,600M |
| **Tarifa Base** | EBITDA Ano 3: COP $5,100M | EBITDA Ano 3: COP $9,385M | EBITDA Ano 3: COP $13,700M |
| **Tarifa +15%** | EBITDA Ano 3: COP $9,000M | EBITDA Ano 3: COP $12,900M | EBITDA Ano 3: COP $16,800M |

---

## 8. Unidades Economicas Clave

| Metrica | Ano 1 | Ano 2 | Ano 3 | Ano 4 | Ano 5 |
|---------|-------|-------|-------|-------|-------|
| CAC (Costo de Adquisicion por Usuario) | COP $8,000 | COP $6,000 | COP $4,000 | COP $3,500 | COP $3,000 |
| ARPU (Ingreso Promedio por Usuario/Mes) | COP $3,500 | COP $4,200 | COP $5,100 | COP $5,600 | COP $6,200 |
| LTV (Valor de Vida del Cliente, 3 anos) | COP $64,000 | COP $98,000 | COP $136,000 | -- | -- |
| LTV/CAC Ratio | 8.0x | 16.3x | 34.0x | -- | -- |
| Payback period por usuario | 2.3 meses | 1.4 meses | 0.8 meses | 0.6 meses | 0.5 meses |
| Transitos por usuario/mes | 12 | 14 | 16 | 17 | 18 |
| Tasa de churn mensual | 3.0% | 2.5% | 2.0% | 1.8% | 1.5% |

> LTV/CAC > 3x desde ano 1 indica unidad economica saludable. El ratio mejora significativamente con escala.

---

## 9. Estructura de Financiamiento

### 9.1 Propuesta de Capital

| Fuente | Monto (COP millones) | % | Tasa/Costo |
|--------|---------------------|---|------------|
| Equity (fondos propios/inversionistas) | $2,500M | 52% | IRR 28-35% |
| Deuda bancaria (banco de desarrollo) | $1,200M | 25% | DTI 12-14% (tasa variable + IPC) |
| Incentivos ANI / Fin.SoS | $600M | 12.5% | Subsidio no reembolsable |
| Leasing equipos (Jetson, camaras) | $500M | 10.5% | Leasing 10-12% |
| **Total** | **$4,800M** | **100%** | WACC estimado: ~15% |

### 9.2 Servicio de Deuda (COP millones)

| Concepto | Ano 1 | Ano 2 | Ano 3 | Ano 4 | Ano 5 |
|----------|-------|-------|-------|-------|-------|
| Saldo deuda bancaria | 1,200 | 1,080 | 960 | 840 | 720 |
| Intereses (12% + IPC) | 200 | 180 | 156 | 130 | 100 |
| Amortizacion capital | 120 | 120 | 120 | 120 | 120 |
| Leasing equipos | 60 | 60 | 60 | 60 | 60 |
| **Total servicio deuda** | **380** | **360** | **336** | **310** | **280** |

> Cobertura de intereses (DSCR): 0.0x (ano 1), 2.1x (ano 2), 28.0x (ano 3). La deuda se cubre holgadamente desde ano 3.

---

## 10. Indicadores de Desempeno (KPIs)

### 10.1 KPIs Financieros

| KPI | Target Ano 1 | Target Ano 3 | Target Ano 5 |
|-----|--------------|--------------|--------------|
| Margen Bruto | 35% | 57% | 69% |
| Margen EBITDA | -14% | 33% | 55% |
| Burn rate mensual (ano 1) | COP $460M | -- | -- |
| Runway (sin ingresos) | 10 meses | -- | -- |
| FCF positivo | -- | Ano 3 Q3 | Permanente |
| Revenue por portico/mes | COP $139M | COP $196M | COP $261M |

### 10.2 KPIs Operativos

| KPI | Target Ano 1 | Target Ano 3 | Target Ano 5 |
|-----|--------------|--------------|--------------|
| Precision LPR | >= 95% | >= 97% | >= 98% |
| Tasa de infracciones | < 12% | < 8% | < 5% |
| Tiempo de cobro (LPR) | < 300 ms | < 250 ms | < 200 ms |
| Disponibilidad sistema | 99.5% | 99.9% | 99.95% |
| Uptime offline portico | 4 horas | 4 horas | 6 horas |
| Usuarios registrados | 45,000 | 250,000 | 600,000 |
| Tiempo de registro | < 5 min | < 4 min | < 3 min |

### 10.3 KPIs de Retencion

| KPI | Target Ano 1 | Target Ano 3 | Target Ano 5 |
|-----|--------------|--------------|--------------|
| Churn mensual | < 3.0% | < 2.0% | < 1.5% |
| NPS (Net Promoter Score) | > 30 | > 50 | > 65 |
| Tasa de pago posterior (72h) | > 40% | > 55% | > 65% |
| Reversas por error | < 2% | < 1% | < 0.5% |

---

## 11. Analisis de Riesgos

### 11.1 Riesgos Principales

| # | Riesgo | Probabilidad | Impacto | Mitigacion |
|---|--------|-------------|---------|------------|
| 1 | Baja tasa de registro de usuarios (adopcion lenta) | Alta | Alto | Marketing agresivo, incentivos de registro, alianzas con aseguradoras |
| 2 | Regulatorio: cambios en IP/REV o tarifas ANI | Media | Alto | Lobby activo, contratos largo plazo, modelo flexible de tarifas |
| 3 | Precision LPR inferior al 95% (condiciones climaticas) | Media | Alto | Camaras IR redundantes, TAG como fallback, calibracion continua |
| 4 | Competencia de GoPass u otros intermediarios | Alta | Medio | Diferenciacion por LPR directo, UX superior, precios competitivos |
| 5 | Ciberataque / brecha de datos (Ley 1581) | Baja | Muy Alto | Pentesting anual, cifrado AES-256/TLS 1.3, equipo de respuesta a incidentes |
| 6 | Dependencia de pasarela de pago (PSE/Wompi) | Media | Medio | Multi-pasarela, fallback automatico, saldo prepago como buffer |
| 7 | Retraso en integracion DIAN (DEE) | Media | Alto | Desarrollo paralelo, homologacion anticipada, documento alternativo temporal |
| 8 | Desconexion prolongada de porticos (offline > 4h) | Baja | Medio | Bateria UPS, sincronizacion automatica, gasification de datos local |

### 11.2 Escenarios de Stress

**Escenario Downside Extremo**: Adopcion lenta (15% registro), 3 porticos solo, tarifas 20% bajo el base
- FCF acumulado ano 5: COP $3,200M (positivo pero marginal)
- Break-even: Ano 5
- IRR: 12-15%

**Escenario Upside**: Adopcion rapida (35% registro), 8 porticos ano 1, tarifas 20% sobre base
- FCF acumulado ano 5: COP $62,000M+
- Break-even: Ano 2 Q4
- IRR: 45-55%

---

## 12. Consideraciones Fiscales y Regulatorias (Colombia)

> Basado en el agente **Tax Strategist**

### 12.1 Impuestos Aplicables

| Impuesto | Tasa | Base | Comentario |
|----------|------|------|------------|
| Impuesto de Renta | 35% | Utilidad gravable | Tarifa general Colombia |
| IVA | 19% | Servicios de peaje | Exento si concesion ANI; gravado si operador privado |
| ICA | 0.4-1.2% | Ingresos brutos | Segun municipio de operacion |
| Estampillas | 1-3% | Ingresos | Pro-departamental, pro-universidad |
| Retencion en la fuente | 2-11% | Pagos recibidos | Segun tipo de ingreso y contraparte |

### 12.2 Beneficios Tributarios Potenciales

| Beneficio | Aplicacion | Beneficio Estimado |
|-----------|------------|-------------------|
| Descuento por inversion en CTeI (CI) | Desarrollo de software LPR/OCR | 30% deduccion del ingreso gravable por inversion en CTeI |
| Exencion rentas de explotacion de infraestructura | Si operador bajo concesion ANI | Posible exon por 10-15 anos del impuesto de renta |
| Zonas francas | Si la plataforma opera desde zona franca | Tarifa renta al 20% (vs 35%) |
| Deduccion acelerada activos fijos | Hardware porticos, equipos | Depreciacion acelerada en 2-3 anos vs 10 anos |

### 12.3 ETR Proyectado (Effective Tax Rate)

| Concepto | Ano 1 | Ano 2 | Ano 3 | Ano 4 | Ano 5 |
|----------|-------|-------|-------|-------|-------|
| Tasa estatutaria | 35% | 35% | 35% | 35% | 35% |
| Descuento CTeI | -5% | -4% | -3% | -2% | -2% |
| Exencion infraestructura | 0% | -10% | -10% | -8% | -5% |
| Incentivos regionales | 0% | -1% | -1% | -1% | -1% |
| **ETR Efectiva** | **0%** | **20%** | **21%** | **24%** | **27%** |

> Ano 1 sin impuestos por perdidas fiscal. ETR mejora con incentivos tributarios de CTeI e infraestructura.

---

## 13. Hitos y Roadmap de Inversion

| Trimestre | Hito | Inversion Acumulada | Revenue Acumulado |
|-----------|------|---------------------|--------------------|
| Q1 | MVP backend + LPR alpha | COP $1,200M | COP $0 |
| Q2 | Integracion DIAN (DEE) + pasarela pagos | COP $2,400M | COP $0 |
| Q3 | Lanzamiento piloto (1-2 porticos) | COP $3,600M | COP $1,500M |
| Q4 | Validacion IP/REV + 5 porticos | COP $4,158M | COP $4,200M |
| Q5-Q6 | Expansion a 8 porticos + app movil | COP $5,598M | COP $12,000M |
| Q7-Q8 | 12 porticos + flotas empresariales | COP $7,578M | COP $30,000M |
| Q9-Q12 | 18 porticos + escala nacional | COP $10,830M | COP $140,000M |

---

## 14. Conclusion y Recomendacion

### Hallazgos Principales

1. **Unidad economica solida**: LTV/CAC > 8x desde ano 1, con payback por usuario < 3 meses. El modelo mejora con escala.
2. **Break-even alcanzable**: FCF positivo en ano 4 (base case) o ano 3 (upside). El riesgo principal es la velocidad de adopcion.
3. **Margen expansion favorable**: Margen bruto escala de 35% a 69% en 5 anos por costos fijos diluidos.
4. **Proteccion regulatoria**: Cumplimiento con IP/REV, DIAN, Ley 1581 crea barreras de entrada significativas.
5. **Incentivos tributarios**: Exencion por CTeI e infraestructura reducen ETR efectiva a 20-27% vs 35% estatutaria.

### Recomendacion del Financial Analyst

**Proceder con la inversion**. El proyecto demuestra:
- IRR base case de 28-35% sobre inversion de COP $4,800M
- Payback 2.5-3.5 anos
- FCF acumulado COP $25,118M al ano 5
- Sensibilidad favorable: incluso en downside extremo, el proyecto es rentable

**Condiciones de entrada recomendadas**:
1. Asegurar contrato/concesion con ANI antes de desplegar los 5 porticos iniciales
2. Validar precision LPR >= 95% en terreno real antes de escalar
3. Securar alianza con al menos 1 intermediario TAG (GoPass) antes de launch
4. Mantener bolsa de contingencia del 10% (COP $378M) intacta los primeros 12 meses
5. Re-evaluar en Q3: si adopcion < 15% de usuarios, pivotar modelo hacia B2B (flotas)

---

*Modelo financiero generado utilizando los agentes: Financial Analyst, FP&A Analyst, Bookkeeper & Controller, Investment Researcher y Tax Strategist. Todos los valores en COP (pesos colombianos). Supuestos basados en benchmark ANI 2024-2025 y regulacion vigente.*