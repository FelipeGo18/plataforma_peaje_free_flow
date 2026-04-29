using Microsoft.AspNetCore.Mvc;
using FreeFlow.Api.DTOs.Staff;

namespace FreeFlow.Api.Controllers.Staff
{
    [ApiController]
    [Route("api/[controller]")]
    public class StaffController : ControllerBase
    {
        private readonly Supabase.Client _supabaseClient;

        //controlador
        public StaffController(Supabase.Client supabaseClient)
        {
            _supabaseClient = supabaseClient;
        }
        
        //endpoint
        [HttpGet]
        public async Task<IActionResult> GetUsers()
        {
            var response = await _supabaseClient.From<UsuarioModel>().Get();

            var usuarios = response.Models.Select(u => new StaffUserDto
            {
                Id            = u.Id,
                Nombre        = u.Nombre ?? "",
                Apellido      = u.Apellido ?? "",
                Email         = u.Email,
                Estado        = u.Estado,
                FechaCreacion = u.FechaCreacion
            });

            return Ok(usuarios);
        }

        [HttpGet("{id:guid}")]
        public async Task<IActionResult> GetUsuarioById(Guid id)
        {
            var usuario = await _supabaseClient.From<UsuarioModel>().Where(u => u.Id == id).Single();

            if (usuario == null)
                return NotFound(new { message = "Usuario no encontrado" });
            
            return Ok(new StaffUserDto
            {
                Id            = usuario.Id,
                Nombre        = usuario.Nombre ?? "",
                Apellido      = usuario.Apellido ?? "",
                Email         = usuario.Email,
                Estado        = usuario.Estado,
                FechaCreacion = usuario.FechaCreacion
            });
        }


        //endpoint
        [HttpPost]
        public async Task<IActionResult> CreateUser([FromBody] StaffUserDto request)
        {
            //logica del post
            return await Task.FromResult(Ok(request));
        }
        
           
    }


}