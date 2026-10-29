# Backend — FreeFlow API (.NET 10)

Lee primero el [`AGENTS.md`](../AGENTS.md) raíz y las reglas en [`reglas_de_negocio.md`](<../4. documentacion/reglas_de_negocio.md>).

## Proyectos

| Proyecto | Contiene | Depende de |
|---|---|---|
| `FreeFlow.Domain` | **Reglas puras**, sin dependencias: catálogo de categorías y resolución de tarifas (`Tarifas/`), estados, deduplicación y categoría de cobro (`Transitos/`), formatos de placa (`Vehiculos/`), dinero COP (`Pagos/`), máquina de estados de infracciones (`Infracciones/`), roles (`Seguridad/`). | — |
| `FreeFlow.Core` | DTOs (`DTOs/<Modulo>/`) e interfaces de servicio (`Interfaces/I<Modulo>Service.cs`). Sin lógica. | — |
| `FreeFlow.Infrastructure` | Modelos de Supabase (`Models/<Modulo>/<X>Model.cs`) y servicios (`Services/<Modulo>Service.cs`) que orquestan Supabase, Stripe y correo usando las reglas de Domain. | Core, Domain, Supabase SDK, Stripe.net |
| `FreeFlow.Api` | Controladores (`Controllers/<Modulo>/`), políticas y filtros (`Seguridad/`), hub SignalR (`Hubs/`), servicios en segundo plano (`Services/`: MQTT, listener RFID, vencimiento de pendientes), `Program.cs`. | Core, Domain, Infrastructure |
| `tests/FreeFlow.Domain.Tests` | xUnit: una prueba por regla `RN-xx` de Domain. | Domain |

Módulos: `Auth`, `Cuenta`, `Detecciones`, `Hardware`, `Infracciones`, `Pagos`, `Staff`, `Tarifas` (y `Categorias`), `Transitos`, `Vehiculos`, `video`.

**Una regla de negocio nueva va en `FreeFlow.Domain` con su prueba**, y el servicio de Infrastructure solo la llama. Así se prueba sin Supabase ni Stripe.

## Comandos

```bash
cd "1. backend"
dotnet build FreeFlow.slnx
dotnet test FreeFlow.slnx               # pruebas de reglas (también en CI)
dotnet run --project FreeFlow.Api      # http://localhost:5087 (launchSettings)
```

En Docker/Render escucha en el puerto 80 (`Dockerfile`). Si agregas un proyecto, agrega su `.csproj` a los `COPY` del `Dockerfile`.

## Base de datos

- Migraciones SQL en `sql/AAAAMMDD_descripcion.sql`. No se aplican solas: se pegan en el SQL Editor de Supabase **antes** de desplegar el código que las usa.
- `sql/20261027_reglas_negocio.sql` agrega `vence_en`, `pagado_con`, `categoria_estimada`, `pago_en_curso_hasta` (tránsitos), `categoria_verificada` (vehículos), `referencia` (movimientos), índices únicos y las funciones `debitar_saldo_transito` y `reservar_transito_pendiente` (solo ejecutables por `service_role`).

## Cómo está hecho

- **Acceso a datos**: Supabase SDK (Postgrest), no Entity Framework. Un modelo es una clase `BaseModel` con `[Table("nombre")]`, `[PrimaryKey("id", false)]` y `[Column("snake_case")]`. Los ids son `string` (UUID) salvo `usuarios` y `roles` (`Guid`).
- **Consultas**: `_supabase.From<XModel>().Where(...).Order(...).Range(...).Get()`. Filtra en la consulta, antes de paginar. Para filtros condicionales usa `IPostgrestTable<T> query = _supabase.From<T>();` y reasigna.
- **Atomicidad**: Postgrest no ofrece transacciones desde el cliente. Lo que debe ser atómico va en una función SQL llamada con `_supabase.Rpc("nombre", new Dictionary<string, object> { ... })` o en un índice único (ver `CuentaService.DebitarSaldoTransitoAsync`, `TransitosService.ReservarPendienteAsync`).
- **Autenticación**: JWT de Supabase Auth, validado contra `{Supabase:Url}/auth/v1`. El id de usuario es el claim `sub` (`Politicas.UserId(User)`). SignalR recibe el token por `?access_token=`.
- **Autorización**: el rol **no está en el token**; lo lee `IUsuarioRolService` de `usuarios.rol_id` → `roles.nombre` (caché 60 s). Políticas en `Seguridad/Politicas.cs`:

  | Política | Roles |
  |---|---|
  | `Staff` | OPERADOR, SUPERVISOR, AUTORIDAD, SUPERADMIN, SYSADMIN, ADMIN |
  | `GestionOperativa` | OPERADOR, SUPERVISOR, SUPERADMIN, SYSADMIN, ADMIN |
  | `GestionTarifas` | SUPERVISOR, SUPERADMIN, SYSADMIN, ADMIN |
  | `Administracion` | SUPERADMIN, SYSADMIN, ADMIN |

- **Ingesta**: `POST /api/transitos`, `/api/transitos/rfid`, `/api/detecciones` y los tópicos MQTT `freeflow/camara` y `freeflow/rfid` terminan todos en `TransitosService.ProcesarAsync`. Los endpoints HTTP llevan `[ServiceFilter(typeof(PorticoAutorizadoFilter))]` (cabecera `X-Portico-Key` = `Porticos:ApiKey`, salvo en modo simulación). Contratos en la skill `contrato-transito`.
- **Cobro**: saldo (`debitar_saldo_transito`, referencia `transito:{transitoId}`) y, si no alcanza, tarjeta con Stripe en COP (`Dinero.AUnidadMenor`) con clave de idempotencia.
- **Pendientes**: `VencimientoPendientesService` llama `VencerPendientesAsync` cada 15 min.
- **Tiempo real**: `IHubContext<TransitosHub>` envía `TransitosHub.EventoNuevoTransito` al grupo `TransitosHub.GrupoOperadores`. No se emiten los duplicados.
- **Serialización**: JSON en `camelCase`.

## Configuración (appsettings / variables de entorno en Render)

| Clave | Para qué | Por defecto |
|---|---|---|
| `Simulacion:Habilitada` | Recarga sin pago, saldo de bienvenida e ingesta sin clave (pruebas) | `true` |
| `Porticos:ApiKey` | Clave que debe mandar la Jetson en `X-Portico-Key` | — |
| `Cors:OrigenesPermitidos` | Lista de orígenes del frontend | sin restringir (con advertencia) |
| `Transitos:VentanaDeduplicacionSegundos` / `PlazoPagoPosteriorHoras` / `MinutosEntreVencimientos` | Parámetros de RN-02 y RN-18 | 30 / 72 / 15 |
| `Transitos:EsperaPlacaTagSegundos` | Placa y TAG del mismo vehículo se unen si sus lecturas difieren menos que esto (RN-06; el edge retiene el TAG 40 s) | 45 |
| `Mqtt:ValidarCertificadoServidor` | Validar el certificado TLS del broker | `true` |
| `RfidAntena:Enabled` | Puente antena LAN → MQTT (solo laboratorio) | `false` |
| `Resend:ApiKey` / `Resend:FromAddress` | Recibos por Resend (para enviar a cualquiera necesita dominio verificado) | — / `onboarding@resend.dev` |
| `Brevo:ApiKey` / `Brevo:FromAddress` | Recibos por Brevo si no hay Resend: basta un remitente verificado (puede ser un Gmail), sin dominio | — |

## Reglas al escribir código aquí

1. **Autorización explícita en cada acción**: `[Authorize]` en la clase y `[Authorize(Policy = Politicas.X)]` en lo que sea de staff. Los datos de un cliente se filtran por su `sub`, nunca por un id de la URL sin comprobar el dueño.
2. **Ingesta**: todo endpoint nuevo que reciba datos del pórtico lleva `PorticoAutorizadoFilter`.
3. **Dinero**: `decimal` en COP enteros. Lo cobrado es la tarifa exacta. Todo cobro lleva clave de idempotencia derivada del `transitoId`.
4. **Deduplicación**: por vehículo + pórtico + ventana (`ReglasTransito.ClaveVehiculo`, `EsDuplicado`), nunca solo por pórtico. La memoria es un primer filtro; la garantía es la BD.
5. **Estados**: usa las constantes de `EstadosTransito` y `EstadosInfraccion`.
6. **Categorías**: solo `FreeFlow.Domain.Tarifas.Categorias`. Nada de tarifas por defecto en código.
7. **Logs** con `ILogger<T>` y parámetros estructurados. Nada de `Console.WriteLine`, tokens ni claves en logs.
8. **Errores**: `ArgumentException` → 400, `KeyNotFoundException` → 404, `InvalidOperationException` → 409, `UnauthorizedAccessException` → 403. No expongas `ex.Message` de excepciones inesperadas.
9. **Configuración** por `IConfiguration`. Nada de IPs, URLs ni claves por defecto que apunten a infraestructura real.

## Agregar un campo o un módulo

1. Regla pura (si hay decisión de negocio) en `FreeFlow.Domain` + prueba en `tests/FreeFlow.Domain.Tests`.
2. DTO en `FreeFlow.Core/DTOs/<Modulo>/` e interfaz en `FreeFlow.Core/Interfaces/`.
3. Modelo en `FreeFlow.Infrastructure/Models/<Modulo>/` y migración en `sql/`.
4. Servicio en `FreeFlow.Infrastructure/Services/` con su `MapToDto`; registro en `Program.cs`.
5. Controlador delgado en `FreeFlow.Api/Controllers/<Modulo>/` con autorización declarada.

La skill `nuevo-endpoint` tiene la plantilla completa.

## Trampas conocidas

- `HardwareController` (`/api/hardware/*`) y `VideoController` no exigen autenticación; el primero expone IPs internas.
- `RfidListenerService` solo sirve en la LAN del laboratorio (apagado por defecto).
- Si la migración SQL no está aplicada, la inserción de tránsitos falla (columnas nuevas) y el cobro por saldo se salta (la función no existe): siempre migrar antes de desplegar.
