import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router';
import { LogOut } from 'lucide-react';
import { authService } from '@/lib/auth';
import { ThemeToggle } from '@/components/theme-toggle';
import { Logo } from './Logo';

export function TopNavBar() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const rol = authService.getRol();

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

  const allLinks = [
    { label: 'Usuario', path: '/cliente', roles: ['cliente', 'operador', 'sysadmin'] },
    { label: 'Operador', path: '/operador', roles: ['operador', 'sysadmin'] },
    { label: 'Cámara', path: '/operador/camara-portico', roles: ['operador', 'sysadmin'] },
    { label: 'Sysadmin', path: '/sysadmin', roles: ['sysadmin'] },
    { label: 'Perfil', path: '/perfil', roles: ['cliente', 'operador', 'sysadmin'] },
  ];

  const navLinks = allLinks.filter(link => link.roles.includes(rol || ''));

  return (
    <nav 
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled 
          ? 'bg-background/80 backdrop-blur-xl border-b border-border shadow-sm' 
          : 'bg-transparent border-transparent'
      }`}
    >
      <div className="max-w-[1920px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
        
        {/* Logo */}
        <NavLink to="/" className="group active:scale-[0.97] transition-transform duration-200 ease-out">
          <Logo className="text-primary transition-colors duration-300 ease-out" />
        </NavLink>

        {/* Links */}
        <div className="hidden lg:flex items-center gap-2 bg-muted/30 p-1 rounded-full border border-border/50">
          {navLinks.map((link) => (
            <NavLink
              key={link.label}
              to={link.path}
              end
              className={({ isActive }) => 
                `px-6 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-[color,background-color,transform] duration-200 ease-out flex items-center gap-2 outline-none cursor-pointer ${
                  isActive 
                    ? 'bg-primary/10 text-primary' 
                    : 'text-muted-foreground hover:text-foreground hover:bg-background/50 active:scale-[0.97]'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-4 shrink-0">
          <ThemeToggle />
          
          {/* Salir */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground hover:bg-background active:scale-[0.95] transition-[color,background-color,transform] duration-200 ease-out"
          >
            <LogOut className="size-3.5" />
            Salir
          </button>
        </div>

      </div>
    </nav>
  );
}
