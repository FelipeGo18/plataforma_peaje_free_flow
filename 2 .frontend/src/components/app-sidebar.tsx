import * as React from "react"
import { NavLink } from "react-router"
import { Home, LogOut } from "lucide-react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar"
import { ThemeToggle } from "@/components/theme-toggle"
import { authService } from "@/lib/auth"
import type { LucideIcon } from "lucide-react"

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
}

export interface NavGroup {
  title?: string
  items: NavItem[]
}

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  groups: NavGroup[]
  title: string
}

export function AppSidebar({ groups, title, ...props }: AppSidebarProps) {
  return (
    <Sidebar 
      {...props} 
      className="border-r border-sidebar-border"
    >
      <SidebarHeader className="p-0">
        <NavLink
          to="/"
          className="h-14 flex items-center gap-2 px-4 border-b border-sidebar-border hover:bg-sidebar-accent/50 transition-colors duration-150 group"
        >
          <div className="size-7 bg-primary flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
            <span className="text-primary-foreground font-bold text-xs font-mono">FF</span>
          </div>
          <span className="text-sm font-bold text-sidebar-foreground uppercase tracking-wider">
            {title}
          </span>
        </NavLink>
      </SidebarHeader>
      <SidebarContent 
        className="py-2 sidebar-scrollbar"
      >
        {groups.map((group, i) => (
          <SidebarGroup key={group.title || i} className="py-2">
            {group.title && (
              <SidebarGroupLabel className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground/60 mb-1 px-4 h-6">
                {group.title}
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton
                      asChild
                      className="group/btn h-10 px-0 rounded-none overflow-hidden"
                    >
                      <NavLink
                        to={item.to}
                        className={({ isActive }) =>
                          `flex items-center gap-3 px-4 w-full h-full transition-all duration-200 border-l-2 ${
                            isActive 
                              ? "bg-sidebar-accent text-sidebar-primary border-sidebar-primary font-bold" 
                              : "text-sidebar-foreground border-transparent hover:bg-sidebar-accent/50"
                          }`
                        }
                      >
                        <item.icon className="size-4 shrink-0 transition-transform group-hover/btn:scale-110" />
                        <span className="truncate">{item.label}</span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="p-3 border-t border-sidebar-border gap-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <NavLink to="/" end className="flex items-center gap-3">
                <Home className="size-4" />
                <span>Volver a la Web</span>
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton 
              onClick={() => authService.logout()}
              className="text-muted-foreground hover:text-destructive hover:bg-destructive/5 transition-colors"
            >
              <LogOut className="size-4" />
              <span>Cerrar Sesión</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <SidebarSeparator className="my-1" />
        <div className="flex items-center justify-between px-2">
          <span className="text-[10px] text-muted-foreground font-mono font-bold uppercase tracking-tighter">v0.1.0</span>
          <ThemeToggle />
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
