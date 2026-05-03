import { Outlet } from 'react-router'
import { Sidebar, type NavGroup } from '@/components/sidebar'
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
    <div className="min-h-screen bg-background">
      <Sidebar groups={operadorGroups} title="Operador" />
      <main className="ml-60 p-6">
        <Outlet />
      </main>
    </div>
  )
}
