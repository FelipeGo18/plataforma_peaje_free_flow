import { createBrowserRouter, Navigate } from 'react-router'
import { RequireRole } from '@/components/auth/RequireRole'

// Layouts
import { PublicLayout } from '@/layouts/public-layout'
import { ClienteLayout } from '@/layouts/cliente-layout'
import { OperadorLayout } from '@/layouts/operador-layout'
import { SysadminLayout } from '@/layouts/sysadmin-layout'

// Public pages
import { LandingPage } from '@/pages/landing'
import { LoginPage } from '@/pages/login'
import { RegistroPage } from '@/pages/registro'
import { PerfilPage } from '@/pages/perfil'
import { AuthCallbackPage } from '@/pages/auth-callback'

// Hub
import { CommandHub } from '@/pages/hub/command-hub'

// Cliente pages
import { PagosPendientes } from '@/pages/cliente/pagos-pendientes'
import { Vehiculos } from '@/pages/cliente/vehiculos'
import { MetodosPago } from '@/pages/cliente/metodos-pago'
import { Historial } from '@/pages/cliente/historial'
import { Pqr } from '@/pages/cliente/pqr'

// Operador pages
import { MonitoreoVivo } from '@/pages/operador/monitoreo-vivo'
import { Transacciones } from '@/pages/operador/transacciones'
import { Infracciones } from '@/pages/operador/infracciones'
import { Reportes } from '@/pages/operador/reportes'
import { TarifasV2 as Tarifas } from '@/pages/operador/tarifas'
import { Hardware } from '@/pages/operador/hardware'

// Sysadmin pages
import { UsuariosStaff } from '@/pages/sysadmin/usuarios-staff'
import { Integraciones } from '@/pages/sysadmin/integraciones'
import { Auditoria } from '@/pages/sysadmin/auditoria'
import { Parametros } from '@/pages/sysadmin/parametros'

export const router = createBrowserRouter([
  // ─── Public ───
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <LoginPage /> },
      { path: '/auth/callback', element: <AuthCallbackPage /> },
      { path: '/registro', element: <RegistroPage /> },
    ],
  },

  // ─── Cliente ───
  {
    element: <RequireRole allowedRoles={['cliente']} />,
    children: [
      {
        path: '/cliente',
        element: <ClienteLayout />,
        children: [
          { index: true, element: <Navigate to="hub" replace /> },
          { path: 'hub', element: <CommandHub /> },
          { path: 'pagos-pendientes', element: <PagosPendientes /> },
          { path: 'vehiculos', element: <Vehiculos /> },
          { path: 'metodos-pago', element: <MetodosPago /> },
          { path: 'historial', element: <Historial /> },
          { path: 'pqr', element: <Pqr /> },
          { path: 'perfil', element: <PerfilPage /> },
        ],
      },
    ],
  },

  // ─── Operador ───
  {
    element: <RequireRole allowedRoles={['operador']} />,
    children: [
      {
        path: '/operador',
        element: <OperadorLayout />,
        children: [
          { index: true, element: <Navigate to="hub" replace /> },
          { path: 'hub', element: <CommandHub /> },
          { path: 'monitoreo-vivo', element: <MonitoreoVivo /> },
          { path: 'transacciones', element: <Transacciones /> },
          { path: 'infracciones', element: <Infracciones /> },
          { path: 'reportes', element: <Reportes /> },
          { path: 'tarifas', element: <Tarifas /> },
          { path: 'hardware', element: <Hardware /> },
          { path: 'perfil', element: <PerfilPage /> },
        ],
      },
    ],
  },

  // ─── SuperAdmin (solo rol sysadmin) ───
  {
    element: <RequireRole allowedRoles={['sysadmin']} />,
    children: [
      {
        path: '/sysadmin',
        element: <SysadminLayout />,
        children: [
          { index: true, element: <Navigate to="hub" replace /> },
          { path: 'hub', element: <CommandHub /> },
          { path: 'usuarios-staff', element: <UsuariosStaff /> },
          { path: 'integraciones', element: <Integraciones /> },
          { path: 'auditoria', element: <Auditoria /> },
          { path: 'parametros', element: <Parametros /> },
          { path: 'perfil', element: <PerfilPage /> },
          { path: 'monitoreo-vivo', element: <MonitoreoVivo /> },
          { path: 'transacciones', element: <Transacciones /> },
          { path: 'infracciones', element: <Infracciones /> },
          { path: 'reportes', element: <Reportes /> },
          { path: 'tarifas', element: <Tarifas /> },
          { path: 'hardware', element: <Hardware /> },
          { path: 'pagos-pendientes', element: <PagosPendientes /> },
          { path: 'vehiculos', element: <Vehiculos /> },
          { path: 'metodos-pago', element: <MetodosPago /> },
          { path: 'historial', element: <Historial /> },
          { path: 'pqr', element: <Pqr /> },
        ],
      },
    ],
  },
])
