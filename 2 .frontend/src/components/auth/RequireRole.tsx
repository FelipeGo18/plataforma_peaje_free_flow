import { Navigate, Outlet } from 'react-router';
import { authService } from '@/lib/auth';

interface RequireRoleProps {
  /** Roles permitidos para acceder a esta sección */
  allowedRoles: string[];
}

/**
 * Guard de ruta basado en rol.
 * - Si no está autenticado → redirige a /login
 * - Si el rol no está permitido → redirige a la home de su rol
 */
export function RequireRole({ allowedRoles }: RequireRoleProps) {
  const token = authService.getToken();
  const rol   = authService.getRol();

  if (!token || !authService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  if (!rol || !allowedRoles.includes(rol)) {
    // Redirigir al área correcta según su rol
    const home = authService.getRedirectByRol(rol);
    return <Navigate to={home} replace />;
  }

  return <Outlet />;
}
