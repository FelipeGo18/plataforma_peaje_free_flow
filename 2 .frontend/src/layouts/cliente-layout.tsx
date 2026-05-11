import { Outlet } from 'react-router'
import { TopNavBar } from '@/components/layout/top-nav-bar'

export function ClienteLayout() {
  return (
    <div className="min-h-screen bg-background">
      <TopNavBar />
      <main className="pt-16">
        <Outlet />
      </main>
    </div>
  )
}
