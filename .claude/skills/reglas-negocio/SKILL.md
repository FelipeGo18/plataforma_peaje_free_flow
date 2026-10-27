---
name: reglas-negocio
description: Reglas de negocio de la plataforma de peaje free-flow (cobro de tránsitos, deduplicación, categorías MOTO/I-V/IE, tarifas, pagos en COP, saldo prepago, pago posterior de 72 h, infracciones, roles). Cárgala antes de diseñar, implementar o revisar cualquier cambio que toque tránsitos, cobros, tarifas, categorías, vehículos, pagos, saldo, infracciones, roles o la ingesta desde la Jetson.
---

# Reglas de negocio — cómo usarlas

La fuente de verdad es `4. documentacion/reglas_de_negocio.md`. Léela completa antes de seguir; este archivo solo resume cómo aplicarla.

## Pasos

1. **Identifica las reglas que toca tu cambio** por su ID (`RN-xx`) y anótalas. Si no encuentras una regla que cubra el caso, no inventes el comportamiento: pregunta al usuario y, cuando decida, agrega la regla al documento con fecha.
2. **Revisa la columna "Estado en código"**. Si la regla está ❌ o ⚠️, el código actual no es un ejemplo a copiar. El detalle está en `4. documentacion/diagnostico_2026-10.md`.
3. **Implementa respetando las invariantes** de abajo.
4. **Cita los IDs** en el mensaje de commit y en la descripción del PR (`fix(tarifas): usar tarifa vigente en la fecha del tránsito (RN-11)`).
5. **Si tu cambio corrige una regla**, actualiza su estado en `reglas_de_negocio.md` y quita o marca el hallazgo en el diagnóstico.

## Invariantes que nunca se rompen

- Un vehículo no se cobra dos veces en el mismo pórtico dentro de la ventana (30 s por defecto). La clave es **vehículo + pórtico**, no solo pórtico.
- El mismo `transitoId` nunca produce dos cobros.
- Todo monto está en COP enteros y lo cobrado a la pasarela es exactamente la tarifa.
- La tarifa es la vigente en la **fecha del tránsito** para ese pórtico. No hay tarifas inventadas en código.
- Placa no registrada o cobro fallido → `pendiente` con 72 h para pagar → débito automático → `infraccion`. Nunca infracción inmediata.
- El saldo prepago solo sube con una recarga pagada y nunca queda negativo.
- El rol nunca viene del cliente; la autorización se valida en el backend.
- Catálogo único de categorías: `MOTO`, `I`, `II`, `III`, `IV`, `V`, `IE_GRUA`, `IE_REMOLQUE`, `IE_CARGA_PESADA`, `IE_EXTRA_DIM`, `IE_RUTA_ESP`, `IE_ESCOLAR`, `IE_OFICIAL`, `IE_DIPLOMATICO`. Exentas: `MOTO`, `IE_OFICIAL`, `IE_DIPLOMATICO`.

## Estados válidos

- Tránsito: `cobrado`, `exento`, `pendiente`, `infraccion`, `revertido`.
- Infracción: `pendiente` → `notificada` → `reportada_simit`; desde cualquiera de esos → `apelada` | `pagada` | `anulada`; `apelada` → `pendiente` | `pagada` | `anulada`. `pagada` y `anulada` son terminales.

## Decisiones tomadas (2026-10-27)

- Catálogo ANI (`MOTO` + I–V + IE) en vez del I–VII de los requerimientos.
- Cobro: **saldo prepago primero, tarjeta de respaldo**.
- Categorías exentas: las confirma el staff; mientras tanto se cobran como I. Sin vehículo registrado, solo una placa de moto da exención.
- Pendiente de una placa o TAG sin cuenta: al vencer las 72 h pasa directo a infracción (no hay a quién debitar).
- **Modo simulación** (`Simulacion:Habilitada`, por defecto `true`): recarga sin pago, saldo de bienvenida e ingesta sin clave de pórtico, para pruebas. No lo uses como argumento para relajar reglas fuera de ese modo.

## Dónde está cada regla en el código

- Reglas puras: `1. backend/FreeFlow.Domain` (`Tarifas/Categorias.cs`, `Tarifas/ResolvedorTarifa.cs`, `Transitos/ReglasTransito.cs`, `Vehiculos/Placa.cs`, `Pagos/Dinero.cs`, `Infracciones/EstadosInfraccion.cs`, `Seguridad/Roles.cs`).
- Pruebas: `1. backend/tests/FreeFlow.Domain.Tests` (`dotnet test FreeFlow.slnx`). Una regla nueva o corregida lleva su prueba.
- Orquestación (Supabase, Stripe): `1. backend/FreeFlow.Infrastructure/Services/TransitosService.cs`, `CuentaService.cs`, `StripePagosService.cs`.
