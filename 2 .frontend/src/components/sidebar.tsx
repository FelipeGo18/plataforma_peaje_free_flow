import { NavLink } from 'react-router'
import { ThemeToggle } from '@/components/theme-toggle'
import type { LucideIcon } from 'lucide-react'
import { Home } from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
}

interface SidebarProps {
  items: NavItem[]
  title: string
}

export function Sidebar({ items, title }: SidebarProps) {
  return (
    <aside className="fixed top-0 left-0 h-screen w-60 bg-sidebar border-r border-sidebar-border flex flex-col z-40">
      {/* Header */}
      <div className="h-14 flex items-center gap-2 px-4 border-b border-sidebar-border">
        <div className="size-7 bg-primary flex items-center justify-center">
          <span className="text-primary-foreground font-bold text-xs font-mono">FF</span>
        </div>
        <span className="text-sm font-bold text-sidebar-foreground uppercase tracking-wider">
          {title}
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-2 overflow-y-auto">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2.5 text-sm transition-colors duration-150 ${isActive
                ? 'bg-sidebar-accent text-sidebar-primary font-semibold border-l-2 border-sidebar-primary'
                : 'text-sidebar-foreground hover:bg-sidebar-accent border-l-2 border-transparent'
              }`
            }
          >
            <item.icon className="size-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-sidebar-border">
        <NavLink
          to="/"
          className="flex items-center gap-3 px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent rounded-md transition-colors duration-150 mb-2"
          end
        >
          <Home className="size-4 shrink-0" />
          <span>Volver a la Web</span>
        </NavLink>
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground font-mono">v0.1.0</span>
          <ThemeToggle />
        </div>
      </div>
    </aside>
  )
}
