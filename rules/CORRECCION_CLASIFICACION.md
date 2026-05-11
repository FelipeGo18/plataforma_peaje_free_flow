# ✅ CORRECCIÓN: Clasificación Oficial de Peajes Colombia

## 🎯 Resumen de la Corrección

He actualizado TODO el sistema con la **clasificación oficial correcta** de peajes en Colombia según normativa ANI.

---

## ❌ ANTES (Incorrecto)

| Categoría | Descripción Anterior |
|-----------|---------------------|
| I | Motocicletas |
| II | Automóviles |
| III | Buses |
| IV | Camiones 3-4 ejes |
| V | Camiones 5+ ejes |

**Problema:** Esta clasificación estaba incorrecta y no seguía la normativa oficial.

---

## ✅ AHORA (Correcto - Normativa ANI)

| Categoría | Descripción Oficial | Tarifa 2026 |
|-----------|---------------------|-------------|
| **MOTO** | Motocicletas (EXENTAS) | $0 |
| **I** | Eje trasero llanta SENCILLA | $20.900 |
| **II** | Eje trasero llanta DOBLE + C2 | $24.400 |
| **III** | Camiones 3-4 ejes | $49.000 |
| **IV** | Camiones 5 ejes | $58.600 |
| **V** | Camiones 6+ ejes | $67.600 |

---

## 🔑 Cambios Clave

### 1. **Motocicletas NO están en Cat I-V**
- Son una categoría aparte: `MOTO`
- Exentas por Ley 769/2002
- Valor: $0

### 2. **Categoría I: Criterio de llanta trasera SENCILLA**
**ANTES:** Asignaba I a motos (incorrecto)  
**AHORA:** I = Vehículos con eje trasero de UNA llanta por lado

**Incluye:**
- Autos sedán (Toyota Corolla, Chevrolet Spark)
- Camperos con llanta sencilla
- Camionetas pick-up llanta sencilla
- Taxis

**Característica física:** `[O]---[O]` (1 llanta/lado en eje trasero)

### 3. **Categoría II: Criterio de llanta trasera DOBLE**
**ANTES:** Solo automóviles (incorrecto)  
**AHORA:** II = Vehículos con eje trasero de DOS llantas por lado + Camiones 2 ejes

**Incluye:**
- Buses intermunicipales
- Busetas
- Microbuses con doble llanta
- Camiones de 2 ejes (C2p y C2G)

**Característica física:** `[O]---[OO]` (2 llantas/lado en eje trasero)

**Subdivisión por PBV:**
- C2p: < 10,1 toneladas
- C2G: ≥ 10,1 toneladas

### 4. **Categorías III-V: Sin cambios**
Estas sí estaban correctas, solo se basan en número de ejes.

---

## 📁 Archivos Actualizados

### 1. Base de Datos ✅
**Archivo:** `tarifas_oficiales_colombia_2026.sql`
- Categorías correctas I-V
- MOTO como categoría especial
- Categorías IE con nombres descriptivos

### 2. Documentación ✅
**Archivo:** `CLASIFICACION_OFICIAL_COLOMBIA.md`
- Explicación detallada de cada categoría
- Ejemplos visuales con configuraciones de ejes
- Guía de identificación paso a paso
- Referencias oficiales (ANI, Unión del Sur)

### 3. Frontend ✅
**Archivo:** `2 .frontend/src/pages/operador/tarifas.tsx`
- Descripciones actualizadas con emojis
- MOTO como categoría separada
- Explicación del criterio llanta sencilla/doble

### 4. Sistema de Detección ✅
**Archivo:** `3. deteccion/jetson_unified.py`
- Mapeo actualizado: Moto → MOTO
- Mapeo actualizado: Carro → I
- Comentarios explicando limitaciones de detección visual

---

## ⚠️ Limitación Importante del Sistema

### Problema de Detección Visual

La clasificación oficial I vs II se basa en el **tipo de llanta trasera**:
- Cat I: Llanta SENCILLA (1 llanta/lado)
- Cat II: Llanta DOBLE (2 llantas/lado)

**La cámara NO puede detectar** esto confiablemente desde vista frontal/lateral.

### Solución Implementada

#### Para Vehículos REGISTRADOS (Flujo Normal) ✅
```
1. Usuario registra vehículo en frontend
2. Usuario selecciona categoría correcta manualmente
3. Sistema guarda en BD: placa + categoría real
4. Al detectar placa → Backend usa categoría de BD
→ PRECISO ✅
```

#### Para Vehículos NO REGISTRADOS (Infracciones) ⚠️
```
1. Cámara detecta tipo visual (Carro/Bus/Camión)
2. Sistema mapea aproximado:
   - Carro → Cat I (asume llanta sencilla)
   - Bus → Cat II (siempre doble llanta)
   - Camión → Cat II (asume 2 ejes doble llanta)
3. Backend crea infracción con categoría aproximada
→ PUEDE TENER ERRORES ⚠️
```

**Recomendación:** Para el MVP, la precisión depende de que los usuarios registren correctamente sus vehículos.

---

## 🚀 Para Aplicar los Cambios

### 1. Ejecutar SQL en Supabase
```sql
-- Archivo: tarifas_oficiales_colombia_2026.sql
-- Copiar y pegar en SQL Editor
```

### 2. Verificar Backend
```bash
cd "1. backend/FreeFlow.Api"
dotnet run

# Endpoint: GET http://localhost:5087/api/tarifas
```

### 3. Verificar Frontend
```bash
cd "2 .frontend"
npm run dev

# Navegar a: /operador/tarifas
```

### 4. Probar Flujo Completo
```
1. Registrar usuario
2. Agregar vehículo con categoría I (auto llanta sencilla)
3. Ejecutar Jetson: python3 jetson_unified.py
4. Verificar que cobra según categoría registrada
```

---

## 📊 Tabla Comparativa Final

| Aspecto | ❌ Antes | ✅ Ahora (Oficial) |
|---------|----------|-------------------|
| **Motos** | Categoría I | Categoría MOTO (aparte) |
| **Criterio Cat I** | "Automóviles" | Eje trasero llanta sencilla |
| **Criterio Cat II** | "Buses" | Eje trasero llanta doble + C2 |
| **Cat I incluye** | Motos | Autos, camperos (llanta sencilla) |
| **Cat II incluye** | Autos + buses | Buses + camiones 2 ejes (doble llanta) |
| **Tarifa Cat I** | $0 (motos) | $20.900 (autos llanta sencilla) |
| **Tarifa Cat II** | $14.000 | $24.400 |
| **Subdivisión C2** | No existía | C2p (<10.1t) y C2G (≥10.1t) |

---

## 📚 Referencias Oficiales

- **ANI:** Agencia Nacional de Infraestructura - www.ani.gov.co
- **Unión del Sur:** uniondelsur.co/peajes (Resolución 20253040025055)
- **Ministerio de Transporte:** mintransporte.gov.co
- **Ley 769 de 2002:** Código Nacional de Tránsito (exención motos)

---

## ✅ Checklist de Implementación

- [x] SQL actualizado con categorías oficiales
- [x] Documentación completa creada
- [x] Frontend actualizado con descripciones correctas
- [x] Sistema de detección con mapeo corregido
- [x] Comentarios explicando limitaciones
- [x] Referencias oficiales documentadas
- [ ] Ejecutar SQL en Supabase (pendiente)
- [ ] Probar flujo completo (pendiente)

---

**Fecha de corrección:** 10 de mayo de 2026  
**Base:** Normativa ANI + Resolución Unión del Sur 2026  
**Estado:** ✅ Código actualizado, pendiente aplicar en BD
