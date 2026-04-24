import { Outlet } from 'react-router'
import { Sidebar, type NavItem } from '@/components/sidebar'
import {
  LayoutDashboard,
  CreditCard,
  Car,
  Wallet,
  History,
  HelpCircle,
} from 'lucide-react'

const clienteNav: NavItem[] = [
  { label: 'Dashboard', to: '/cliente/dashboard', icon: LayoutDashboard },
  { label: 'Pagos Pendientes', to: '/cliente/pagos-pendientes', icon: CreditCard },
  { label: 'Vehículos', to: '/cliente/vehiculos', icon: Car },
  { label: 'Métodos de Pago', to: '/cliente/metodos-pago', icon: Wallet },
  { label: 'Historial', to: '/cliente/historial', icon: History },
  { label: 'PQR', to: '/cliente/pqr', icon: HelpCircle },
]

export function ClienteLayout() {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar items={clienteNav} title="Free-Flow" />
      <main className="ml-60 p-6">
        <Outlet />
      </main>
    </div>
  )
}
