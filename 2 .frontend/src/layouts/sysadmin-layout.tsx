import { Outlet } from 'react-router'
import { Sidebar, type NavItem } from '@/components/sidebar'
import {
  Users,
  Plug,
  FileText,
  Settings,
} from 'lucide-react'

const sysadminNav: NavItem[] = [
  { label: 'Usuarios Staff', to: '/sysadmin/usuarios-staff', icon: Users },
  { label: 'Integraciones', to: '/sysadmin/integraciones', icon: Plug },
  { label: 'Auditoría', to: '/sysadmin/auditoria', icon: FileText },
  { label: 'Parámetros', to: '/sysadmin/parametros', icon: Settings },
]

export function SysadminLayout() {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar items={sysadminNav} title="SuperAdmin" />
      <main className="ml-60 p-6">
        <Outlet />
      </main>
    </div>
  )
}
