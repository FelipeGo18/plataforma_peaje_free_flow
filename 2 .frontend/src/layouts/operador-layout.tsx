import { Outlet } from 'react-router'
import { Sidebar, type NavItem } from '@/components/sidebar'
import {
  MonitorPlay,
  Search,
  AlertTriangle,
  BarChart3,
  DollarSign,
  Cpu,
} from 'lucide-react'

const operadorNav: NavItem[] = [
  { label: 'Monitoreo en Vivo', to: '/operador/monitoreo-vivo', icon: MonitorPlay },
  { label: 'Transacciones', to: '/operador/transacciones', icon: Search },
  { label: 'Infracciones', to: '/operador/infracciones', icon: AlertTriangle },
  { label: 'Reportes', to: '/operador/reportes', icon: BarChart3 },
  { label: 'Tarifas', to: '/operador/tarifas', icon: DollarSign },
  { label: 'Hardware', to: '/operador/hardware', icon: Cpu },
]

export function OperadorLayout() {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar items={operadorNav} title="Operador" />
      <main className="ml-60 p-6">
        <Outlet />
      </main>
    </div>
  )
}
