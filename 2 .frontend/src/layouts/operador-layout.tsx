import { Outlet } from 'react-router'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { AppSidebar, type NavGroup } from '@/components/app-sidebar'
import {
  MonitorPlay,
  Search,
  AlertTriangle,
  BarChart3,
  DollarSign,
  Cpu,
  User,
} from 'lucide-react'

const operadorGroups: NavGroup[] = [
  {
    items: [
      { label: 'Mi Perfil', to: '/operador/perfil', icon: User },
      { label: 'Monitoreo en Vivo', to: '/operador/monitoreo-vivo', icon: MonitorPlay },
      { label: 'Transacciones', to: '/operador/transacciones', icon: Search },
      { label: 'Infracciones', to: '/operador/infracciones', icon: AlertTriangle },
      { label: 'Reportes', to: '/operador/reportes', icon: BarChart3 },
      { label: 'Tarifas', to: '/operador/tarifas', icon: DollarSign },
      { label: 'Hardware', to: '/operador/hardware', icon: Cpu },
    ]
  }
]

export function OperadorLayout() {
  return (
    <SidebarProvider>
      <AppSidebar groups={operadorGroups} title="Operador" />
      <SidebarInset className="bg-background">
        <main className="p-6">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
