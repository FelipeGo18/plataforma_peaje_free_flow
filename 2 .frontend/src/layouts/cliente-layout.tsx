import { Outlet } from 'react-router'
import { Sidebar, type NavGroup } from '@/components/sidebar'
import {
  LayoutDashboard,
  CreditCard,
  Car,
  Wallet,
  History,
  HelpCircle,
  User,
} from 'lucide-react'

const clienteGroups: NavGroup[] = [
  {
    items: [
      { label: 'Mi Perfil', to: '/cliente/perfil', icon: User },
      { label: 'Dashboard', to: '/cliente/dashboard', icon: LayoutDashboard },
      { label: 'Pagos Pendientes', to: '/cliente/pagos-pendientes', icon: CreditCard },
      { label: 'Vehículos', to: '/cliente/vehiculos', icon: Car },
      { label: 'Métodos de Pago', to: '/cliente/metodos-pago', icon: Wallet },
      { label: 'Historial', to: '/cliente/historial', icon: History },
      { label: 'PQR', to: '/cliente/pqr', icon: HelpCircle },
    ]
  }
]

export function ClienteLayout() {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar groups={clienteGroups} title="Free-Flow" />
      <main className="ml-60 p-6">
        <Outlet />
      </main>
    </div>
  )
}
