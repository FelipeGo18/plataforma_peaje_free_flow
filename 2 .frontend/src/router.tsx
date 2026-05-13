import { createBrowserRouter, Navigate } from 'react-router'
import { RequireRole } from '@/components/auth/RequireRole'

// Layouts
import { PublicLayout } from '@/layouts/public-layout'
import { ClienteLayout } from '@/layouts/cliente-layout'
import { OperadorLayout } from '@/layouts/operador-layout'
import { SysadminLayout } from '@/layouts/sysadmin-layout'
import { AuthenticatedLayout } from '@/layouts/authenticated-layout'

// Public pages
import { LandingPage } from '@/pages/landing'
import { LoginPage } from '@/pages/login'
import { RegistroPage } from '@/pages/registro'
import { AuthCallbackPage } from '@/pages/auth-callback'
import { PerfilPage } from '@/pages/perfil'

// Role Pages (Stacked Layouts)
import ClientePage from '@/pages/cliente/index'
import OperadorPage from '@/pages/operador/index'
import SysadminPage from '@/pages/sysadmin/index'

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
  
  // ─── Protected Routes (Common) ───
  {
    element: <RequireRole allowedRoles={['cliente', 'operador', 'sysadmin']} />,
    children: [
      {
        element: <AuthenticatedLayout />,
        children: [
          { path: '/perfil', element: <div className="p-8"><PerfilPage /></div> },
        ]
      }
    ]
  },

  // ─── Protected Routes by Role ───
  
  // Cliente
  {
    element: <RequireRole allowedRoles={['cliente', 'sysadmin']} />,
    children: [
      {
        path: '/cliente',
        element: <ClienteLayout />,
        children: [
          { index: true, element: <ClientePage /> },
        ]
      }
    ]
  },

  // Operador
  {
    element: <RequireRole allowedRoles={['operador', 'sysadmin']} />,
    children: [
      {
        path: '/operador',
        element: <OperadorLayout />,
        children: [
          { index: true, element: <OperadorPage /> },
        ]
      }
    ]
  },

  // Sysadmin
  {
    element: <RequireRole allowedRoles={['sysadmin']} />,
    children: [
      {
        path: '/sysadmin',
        element: <SysadminLayout />,
        children: [
          { index: true, element: <SysadminPage /> },
        ]
      }
    ]
  },

  // Fallback
  {
    path: '*',
    element: <Navigate to="/" replace />
  }
])
