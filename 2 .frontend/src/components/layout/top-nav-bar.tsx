import { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router';
import { scrollToSection } from '@/pages/hub/command-hub';
import { LogOut, User, Search, AlertTriangle, BarChart3, DollarSign, Cpu, Settings, Users, Plug, FileText, ChevronDown, Home, Car, CreditCard, Clock, MessageSquare, Activity } from 'lucide-react';
import { authService } from '@/lib/auth';
import { ThemeToggle } from '@/components/theme-toggle';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function TopNavBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const rol = authService.getRol();
  const [scrolled, setScrolled] = useState(false);

  const isOnHub = location.pathname === `/${rol}` || location.pathname === `/${rol}/hub`;

  const handleNavItem = (id: string) => {
    performance.mark?.(`nav-${id}-start`);
    if (isOnHub) {
      window.history.replaceState(null, '', `#${id}`);
      scrollToSection(id);
    } else {
      navigate(`/${rol}/hub#${id}`);
      requestAnimationFrame(() => scrollToSection(id));
    }
  };

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        setScrolled(window.scrollY > 20);
        ticking = false;
      });
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = () => {
    authService.logout();
    navigate('/login');
  };

  const getCategories = () => {
    if (rol === 'sysadmin') {
      return [
        {
          title: 'Operación',
          items: [
            { label: 'Transacciones', icon: Search, id: 'transacciones' },
            { label: 'Infracciones', icon: AlertTriangle, id: 'infracciones' },
            { label: 'Tarifas', icon: DollarSign, id: 'tarifas' },
            { label: 'Reportes', icon: BarChart3, id: 'reportes' },
          ]
        },
        {
          title: 'Sistema',
          items: [
            { label: 'Staff', icon: Users, id: 'usuarios-staff' },
            { label: 'Config', icon: Settings, id: 'parametros' },
            { label: 'Integraciones', icon: Plug, id: 'integraciones' },
            { label: 'Auditoría', icon: FileText, id: 'auditoria' },
          ]
        },
        {
          title: 'Monitoreo',
          items: [
            { label: 'Monitoreo Vivo', icon: Activity, id: 'monitoreo-vivo' },
            { label: 'Hardware', icon: Cpu, id: 'hardware' },
          ]
        },
        {
          title: 'Clientes',
          items: [
            { label: 'Vehículos', icon: Car, id: 'vehiculos' },
            { label: 'Pagos Pendientes', icon: DollarSign, id: 'pagos-pendientes' },
            { label: 'Métodos de Pago', icon: CreditCard, id: 'metodos-pago' },
            { label: 'Historial', icon: Clock, id: 'historial' },
            { label: 'PQR', icon: MessageSquare, id: 'pqr' },
          ]
        },
      ];
    }
    if (rol === 'operador') {
      return [
        {
          title: 'Operación',
          items: [
            { label: 'Transacciones', icon: Search, id: 'transacciones' },
            { label: 'Infracciones', icon: AlertTriangle, id: 'infracciones' },
            { label: 'Tarifas', icon: DollarSign, id: 'tarifas' },
            { label: 'Reportes', icon: BarChart3, id: 'reportes' },
          ]
        },
        {
          title: 'Monitoreo',
          items: [
            { label: 'Hardware', icon: Cpu, id: 'hardware' },
          ]
        }
      ];
    }
    // Cliente
    return [
      {
        title: 'Mi Cuenta',
        items: [
          { label: 'Vehículos', icon: Car, id: 'vehiculos' },
          { label: 'Pagos', icon: DollarSign, id: 'pagos-pendientes' },
        ]
      }
    ];
  };

  const categories = getCategories();

  return (
    <nav 
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled 
          ? 'bg-background/80 backdrop-blur-xl border-b border-border shadow-sm' 
          : 'bg-transparent border-transparent'
      }`}
    >
      <div className="max-w-[1920px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
        
        {/* Logo → página inicial (landing) */}
        <NavLink to="/" className="flex items-center gap-3 group">
          <div className="size-8 bg-primary text-primary-foreground flex items-center justify-center font-black tracking-tighter rounded-sm group-hover:scale-105 transition-transform">
            FF
          </div>
          <span className="font-bold tracking-widest text-sm uppercase text-foreground">
            Free Flow
          </span>
        </NavLink>

        {/* Links (Pills & Dropdowns) */}
        <div className="hidden lg:flex items-center gap-1 bg-muted/30 p-1 rounded-full border border-border/50">
          
          {/* Categories Dropdowns */}
          {categories.map((cat) => (
            <DropdownMenu key={cat.title}>
              <DropdownMenuTrigger className="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground hover:bg-background/50 transition-all flex items-center gap-2 outline-none">
                {cat.title}
                <ChevronDown className="size-3 opacity-50" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48 bg-background/95 backdrop-blur-md border-border">
                {cat.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname.includes(item.id);
                  return (
                    <DropdownMenuItem 
                      key={item.id} 
                      onClick={() => handleNavItem(item.id)}
                      className={`flex items-center gap-2 w-full cursor-pointer transition-colors ${
                        isActive ? 'bg-primary/10 text-primary font-bold focus:bg-primary/20 focus:text-primary' : 'text-foreground focus:bg-muted'
                      }`}
                    >
                      <Icon className="size-4" />
                      {item.label}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-4 shrink-0">

          <ThemeToggle />

          {/* Inicio del Panel */}
          <button
            onClick={() => {
              if (isOnHub) {
                scrollToSection('hero');
              } else {
                navigate(`/${rol}`);
              }
            }}
            className="size-8 rounded-full bg-transparent flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted-foreground/20 transition-all"
            title="Ir al inicio del panel"
          >
            <Home className="size-4" />
          </button>

          {/* Perfil */}
          <button
            onClick={() => navigate(`/${rol}/perfil`)}
            className="size-8 rounded-full bg-transparent flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted-foreground/20 transition-all"
            title="Mi Perfil"
          >
            <User className="size-4" />
          </button>
          
          {/* Salir */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground hover:bg-background transition-all"
          >
            <LogOut className="size-3.5" />
            Salir
          </button>
        </div>

      </div>
    </nav>
  );
}
