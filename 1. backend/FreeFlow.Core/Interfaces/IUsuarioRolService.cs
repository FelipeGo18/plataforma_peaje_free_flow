namespace FreeFlow.Core.Interfaces
{
    public interface IUsuarioRolService
    {
        /// <summary>
        /// Nombre del rol del usuario según la tabla usuarios → roles (en mayúsculas), o null si no tiene.
        /// El rol nunca se toma del token ni de la petición (RN-31, RN-32).
        /// </summary>
        Task<string?> GetRolAsync(string userId);
    }
}
