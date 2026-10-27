namespace FreeFlow.Domain.Seguridad
{
    /// <summary>
    /// Roles de la plataforma (RN-30), tal como se guardan en la tabla roles (mayúsculas).
    /// SYSADMIN y ADMIN son los nombres que existen hoy en la BD para el superadmin.
    /// </summary>
    public static class Roles
    {
        public const string Cliente = "CLIENTE";
        public const string Operador = "OPERADOR";
        public const string Supervisor = "SUPERVISOR";
        public const string Autoridad = "AUTORIDAD";
        public const string Superadmin = "SUPERADMIN";
        public const string Sysadmin = "SYSADMIN";
        public const string Admin = "ADMIN";

        /// <summary>Rol que recibe cualquier autorregistro (RN-31).</summary>
        public const string PorDefecto = Cliente;

        public static readonly string[] Administracion = { Superadmin, Sysadmin, Admin };
        public static readonly string[] GestionTarifas = { Supervisor, Superadmin, Sysadmin, Admin };
        public static readonly string[] GestionOperativa = { Operador, Supervisor, Superadmin, Sysadmin, Admin };
        public static readonly string[] Staff = { Operador, Supervisor, Autoridad, Superadmin, Sysadmin, Admin };

        public static string? Normalizar(string? rol) =>
            string.IsNullOrWhiteSpace(rol) ? null : rol.Trim().ToUpperInvariant();

        public static bool Pertenece(string? rol, IEnumerable<string> permitidos)
        {
            var normalizado = Normalizar(rol);
            return normalizado != null && permitidos.Contains(normalizado, StringComparer.OrdinalIgnoreCase);
        }
    }
}
