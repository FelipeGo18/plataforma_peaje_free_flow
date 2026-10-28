using FreeFlow.Domain.Tarifas;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FreeFlow.Api.Controllers.Tarifas
{
    /// <summary>Catálogo único de categorías (RN-07). El frontend lo usa en vez de listas locales.</summary>
    [ApiController]
    [Route("api/[controller]")]
    public class CategoriasController : ControllerBase
    {
        [HttpGet]
        [AllowAnonymous]
        public IActionResult GetCatalogo() =>
            Ok(Categorias.Catalogo.Select(c => new
            {
                codigo = c.Codigo,
                nombre = c.Nombre,
                exenta = c.Exenta,
                requiereVerificacion = Categorias.RequiereVerificacion(c.Codigo)
            }));
    }
}
