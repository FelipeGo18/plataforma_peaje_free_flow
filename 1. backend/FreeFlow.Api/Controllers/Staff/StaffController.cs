using Microsoft.AspNetCore.Mvc;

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
            // Lógica para obtener usuarios.

            return Ok( new List<StaffUserDto>()); //RETORNA LISTA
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