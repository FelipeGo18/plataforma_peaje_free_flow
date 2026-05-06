import { Outlet } from 'react-router'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { AppSidebar, type NavGroup } from '@/components/app-sidebar'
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
    <SidebarProvider>
      <AppSidebar groups={clienteGroups} title="Free-Flow" />
      <SidebarInset className="bg-background">
        <main className="p-6">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
