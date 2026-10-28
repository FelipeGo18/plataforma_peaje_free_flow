---
name: nuevo-endpoint
description: Receta para agregar o modificar un endpoint REST en el backend .NET de la plataforma de peaje (1. backend/) - DTO en Core, interfaz, modelo Supabase, servicio en Infrastructure, controlador con autorización declarada y registro en Program.cs. Úsala al crear un endpoint, agregar un campo a una entidad o exponer una operación nueva al frontend o a la Jetson.
---

# Nuevo endpoint en el backend

Sigue los pasos en orden. Rutas relativas a `1. backend/` (cítalas entre comillas en la terminal).

## 1. Decide la autorización primero

Responde antes de escribir código:

| Quién llama | Atributo | Comprobación adicional |
|---|---|---|
| Cliente sobre sus propios datos | `[Authorize]` | Filtrar por `sub`; si recibes un id en la URL, verifica que el recurso sea del usuario y responde 404 si no |
| Staff (operador, supervisor, autoridad, superadmin) | `[Authorize]` | Leer el rol desde `usuarios.rol_id` → `roles.nombre` y responder 403 si no está permitido. El rol no viene del token ni del body |
| Jetson / pórtico | API key del pórtico (cabecera `X-Portico-Key`) | Nunca `[AllowAnonymous]` sin validación |
| Público (landing, tarifas vigentes) | `[AllowAnonymous]` | Solo lectura y sin datos personales |

Si dudas, es `[Authorize]` + rol de staff.

## 2. Contrato (FreeFlow.Core)

```csharp
// FreeFlow.Core/DTOs/<Modulo>/<Accion>RequestDto.cs
namespace FreeFlow.Core.DTOs.<Modulo>
{
    public class <Accion>RequestDto
    {
        public string Campo { get; set; } = string.Empty;
    }
}
```

Agrega el método a `FreeFlow.Core/Interfaces/I<Modulo>Service.cs`.

## 3. Modelo (FreeFlow.Infrastructure/Models/<Modulo>/)

```csharp
[Table("nombre_tabla")]
public class XModel : BaseModel
{
    [PrimaryKey("id", false)]
    public string Id { get; set; } = string.Empty;

    [Column("campo_snake_case")]
    public string Campo { get; set; } = string.Empty;
}
```

Si la tabla o la columna es nueva, escribe la migración en `1. backend/sql/AAAAMMDD_descripcion.sql` (crea la carpeta si no existe) y avisa al usuario de que hay que aplicarla en Supabase. Si el endpoint necesita unicidad o atomicidad (placa única, un cobro por `transitoId`, débito de saldo), resuélvelo en SQL: restricción `UNIQUE` o función llamada por `rpc`.

## 4. Servicio (FreeFlow.Infrastructure/Services/<Modulo>Service.cs)

- Separa la decisión de negocio en un método `private static` puro que reciba datos y devuelva un resultado. Las llamadas a Supabase y Stripe van alrededor.
- Filtra en la consulta (`.Where(...)`, `.Filter(...)`), no en memoria después de `Range`.
- Lanza `ArgumentException` (entrada inválida), `KeyNotFoundException` (no existe), `InvalidOperationException` (conflicto de negocio), `UnauthorizedAccessException` (sin permiso).
- `ILogger<T>` con parámetros estructurados.
- Termina con un `MapToDto` estático.

## 5. Controlador (FreeFlow.Api/Controllers/<Modulo>/)

```csharp
[ApiController]
[Route("api/[controller]")]
[Authorize]
public class XController : ControllerBase
{
    private readonly IXService _service;
    public XController(IXService service) => _service = service;

    private string GetUserId() =>
        User.FindFirstValue("sub") ?? User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new UnauthorizedAccessException();

    [HttpPost]
    public async Task<IActionResult> Crear([FromBody] CrearXDto dto)
    {
        try
        {
            var result = await _service.CrearAsync(GetUserId(), dto);
            return Ok(result);
        }
        catch (ArgumentException ex)          { return BadRequest(new { message = ex.Message }); }
        catch (KeyNotFoundException ex)       { return NotFound(new { message = ex.Message }); }
        catch (InvalidOperationException ex)  { return Conflict(new { message = ex.Message }); }
        catch (UnauthorizedAccessException)   { return Forbid(); }
    }
}
```

Antes de elegir la ruta, comprueba con `grep -rn 'Route\|Http' FreeFlow.Api/Controllers` que no choque con una existente (ya hay un conflicto en `api/registro/completar`).

## 6. Registro y verificación

1. `builder.Services.AddScoped<IXService, XService>();` en `FreeFlow.Api/Program.cs`.
2. `dotnet build` desde `1. backend/`.
3. Si toca dominio, pide la revisión del agente `revisor-reglas-negocio`.
4. Si el frontend lo consume, agrega la función al servicio correspondiente en `2 .frontend/src/lib/` (skill `nueva-vista`).
