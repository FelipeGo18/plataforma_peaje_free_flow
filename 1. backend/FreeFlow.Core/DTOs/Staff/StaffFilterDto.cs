using System;

namespace FreeFlow.Core.DTOs.Staff
{
    public class StaffFilterDto
    {
        public string? Nombre { get; set; }
        public string? Estado { get; set; }
        public Guid? RolId { get; set; }
        public DateTime? FechaDesde { get; set; }
        public DateTime? FechaHasta { get; set; }
    }
}
