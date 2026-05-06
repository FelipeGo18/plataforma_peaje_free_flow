import { Outlet } from 'react-router'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { AppSidebar, type NavGroup } from '@/components/app-sidebar'
import {
  Users,
  Plug,
  FileText,
  Settings,
  LayoutDashboard,
  CreditCard,
  Car,
  Wallet,
  History,
  HelpCircle,
  MonitorPlay,
  Search,
  AlertTriangle,
  BarChart3,
  DollarSign,
  Cpu,
  User
} from 'lucide-react'

const sysadminGroups: NavGroup[] = [
  {
    title: 'SuperAdmin',
    items: [
      { label: 'Mi Perfil', to: '/sysadmin/perfil', icon: User },
      { label: 'Usuarios Staff', to: '/sysadmin/usuarios-staff', icon: Users },
      { label: 'Integraciones', to: '/sysadmin/integraciones', icon: Plug },
      { label: 'Auditoría', to: '/sysadmin/auditoria', icon: FileText },
      { label: 'Parámetros', to: '/sysadmin/parametros', icon: Settings },
    ]
  },
  {
    title: 'Operador',
    items: [
      { label: 'Monitoreo en Vivo', to: '/sysadmin/monitoreo-vivo', icon: MonitorPlay },
      { label: 'Transacciones', to: '/sysadmin/transacciones', icon: Search },
      { label: 'Infracciones', to: '/sysadmin/infracciones', icon: AlertTriangle },
      { label: 'Reportes', to: '/sysadmin/reportes', icon: BarChart3 },
      { label: 'Tarifas', to: '/sysadmin/tarifas', icon: DollarSign },
      { label: 'Hardware', to: '/sysadmin/hardware', icon: Cpu },
    ]
  },
  {
    title: 'Cliente',
    items: [
      { label: 'Dashboard', to: '/sysadmin/dashboard-cliente', icon: LayoutDashboard },
      { label: 'Pagos Pendientes', to: '/sysadmin/pagos-pendientes', icon: CreditCard },
      { label: 'Vehículos', to: '/sysadmin/vehiculos', icon: Car },
      { label: 'Métodos de Pago', to: '/sysadmin/metodos-pago', icon: Wallet },
      { label: 'Historial', to: '/sysadmin/historial', icon: History },
      { label: 'PQR', to: '/sysadmin/pqr', icon: HelpCircle },
    ]
  }
]

export function SysadminLayout() {
  return (
    <SidebarProvider>
      <AppSidebar groups={sysadminGroups} title="Free-Flow" />
      <SidebarInset className="bg-background">
        <main className="p-6">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
