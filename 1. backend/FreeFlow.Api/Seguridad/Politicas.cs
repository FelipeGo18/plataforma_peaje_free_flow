using System.Security.Claims;
using FreeFlow.Core.Interfaces;
using FreeFlow.Domain.Seguridad;
using Microsoft.AspNetCore.Authorization;

namespace FreeFlow.Api.Seguridad
{
    /// <summary>
    /// Políticas de autorización por rol (RN-32). El rol se lee de la BD (usuarios → roles),
    /// nunca del token ni de la petición.
    /// </summary>
    public static class Politicas
    {
        /// <summary>Operador, supervisor, autoridad o administración.</summary>
        public const string Staff = "Staff";
        /// <summary>Operador, supervisor o administración: cambia estados de infracciones, verifica vehículos.</summary>
        public const string GestionOperativa = "GestionOperativa";
        /// <summary>Supervisor o administración: crea y edita tarifas (RN-13).</summary>
        public const string GestionTarifas = "GestionTarifas";
        /// <summary>Superadmin: usuarios staff y roles.</summary>
        public const string Administracion = "Administracion";

        public static void Registrar(AuthorizationOptions options)
        {
            options.AddPolicy(Staff, p => p.RequireAuthenticatedUser().AddRequirements(new RolRequirement(Roles.Staff)));
            options.AddPolicy(GestionOperativa, p => p.RequireAuthenticatedUser().AddRequirements(new RolRequirement(Roles.GestionOperativa)));
            options.AddPolicy(GestionTarifas, p => p.RequireAuthenticatedUser().AddRequirements(new RolRequirement(Roles.GestionTarifas)));
            options.AddPolicy(Administracion, p => p.RequireAuthenticatedUser().AddRequirements(new RolRequirement(Roles.Administracion)));
        }

        public static string? UserId(ClaimsPrincipal user) =>
            user.FindFirstValue("sub") ?? user.FindFirstValue(ClaimTypes.NameIdentifier);
    }

    public sealed class RolRequirement : IAuthorizationRequirement
    {
        public RolRequirement(IEnumerable<string> rolesPermitidos) => RolesPermitidos = rolesPermitidos.ToArray();
        public IReadOnlyCollection<string> RolesPermitidos { get; }
    }

    public sealed class RolAuthorizationHandler : AuthorizationHandler<RolRequirement>
    {
        private readonly IUsuarioRolService _roles;

        public RolAuthorizationHandler(IUsuarioRolService roles) => _roles = roles;

        protected override async Task HandleRequirementAsync(AuthorizationHandlerContext context, RolRequirement requirement)
        {
            var userId = Politicas.UserId(context.User);
            if (string.IsNullOrEmpty(userId)) return;

            var rol = await _roles.GetRolAsync(userId);
            if (Roles.Pertenece(rol, requirement.RolesPermitidos))
                context.Succeed(requirement);
        }
    }
}
