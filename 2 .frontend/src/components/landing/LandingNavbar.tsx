import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ThemeToggle } from '@/components/theme-toggle'
import { Menu, X, LogOut, LayoutDashboard, User, ChevronDown } from 'lucide-react'
import { authService } from '@/lib/auth'

const NAV_LINKS = [
  { label: 'Soluciones', href: '#soluciones' },
  { label: 'Cómo Funciona', href: '#como-funciona' },
  { label: 'Contacto', href: '#contacto' },
]

export function LandingNavbar() {
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [isLogged, setIsLogged] = useState(false)
  const [userEmail, setUserEmail] = useState('')
  const [userHome, setUserHome] = useState('/')
  const [userRol, setUserRol] = useState<string | null>(null)
  const navRef = useRef<HTMLElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 60)
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()

    const token = authService.getToken()
    const email = localStorage.getItem('user_email') ?? ''
    const rol   = authService.getRol()
    setIsLogged(!!token)
    setUserEmail(email)
    setUserRol(rol)
    setUserHome(authService.getRedirectByRol(rol))

    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Obtener nombre para mostrar (nombre completo o email)
  const userNombre = localStorage.getItem('user_nombre') || ''
  const userApellido = localStorage.getItem('user_apellido') || ''
  const displayName = userNombre && userApellido 
    ? `${userNombre} ${userApellido}`
    : userNombre || userEmail.split('@')[0]

  // Cerrar dropdown al hacer click fuera
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const scrollToSection = (href: string) => {
    setMobileOpen(false)
    const el = document.getElementById(href.replace('#', ''))
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  const initials = userNombre 
    ? userNombre.slice(0, 2).toUpperCase()
    : userEmail.split('@')[0].slice(0, 2).toUpperCase() || 'U'

  const rolLabel: Record<string, string> = {
    sysadmin: 'Super Admin',
    operador: 'Operador',
    cliente: 'Cliente',
  }

  return (
    <nav ref={navRef} className={`landing-nav ${scrolled ? 'scrolled' : ''}`}>

      {/* Logo */}
      <Link to="/" className="flex items-center gap-2.5 z-10">
        <div className="size-8 bg-primary flex items-center justify-center">
          <span className="text-primary-foreground font-bold text-xs font-mono">FF</span>
        </div>
        <span className={`font-bold uppercase tracking-wider text-sm transition-colors duration-300 ${scrolled ? 'text-foreground' : 'text-white'}`}>
          Free-Flow
        </span>
      </Link>

      {/* Desktop links */}
      <div className="hidden md:flex items-center gap-8">
        {NAV_LINKS.map((link) => (
          <button
            key={link.href}
            onClick={() => scrollToSection(link.href)}
            className={`text-sm font-medium transition-colors duration-200 hover:text-primary cursor-pointer ${scrolled ? 'text-muted-foreground' : 'text-white/80'}`}
          >
            {link.label}
          </button>
        ))}
      </div>

      {/* Desktop actions */}
      <div className="hidden md:flex items-center gap-3">
        <ThemeToggle />
        {isLogged ? (
          <div className="relative ml-2" ref={dropdownRef}>
            {/* Avatar button */}
            <button
              onClick={() => setDropdownOpen((v) => !v)}
              className="flex items-center gap-2 group"
              aria-label="Menú de usuario"
            >
              <div className="size-9 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm ring-2 ring-primary/30 group-hover:ring-primary/60 transition-all duration-200">
                {initials}
              </div>
              <ChevronDown className={`size-4 transition-transform duration-200 ${scrolled ? 'text-muted-foreground' : 'text-white/80'} ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown */}
            {dropdownOpen && (
              <div className="absolute right-0 top-full mt-3 w-64 bg-background border border-border rounded-sm shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                {/* Header */}
                <div className="px-4 py-3 border-b border-border bg-muted/40">
                  <div className="flex items-center gap-3">
                    <div className="size-9 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{displayName}</p>
                      <p className="text-xs text-muted-foreground">{rolLabel[userRol ?? ''] ?? 'Usuario'}</p>
                    </div>
                  </div>
                </div>

                {/* Options */}
                <div className="py-1">
                  <button
                    onClick={() => { setDropdownOpen(false); navigate('/perfil') }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-muted/60 transition-colors duration-150"
                  >
                    <User className="size-4 text-muted-foreground" />
                    Mi Perfil
                  </button>

                  <button
                    onClick={() => { setDropdownOpen(false); navigate(userHome) }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-muted/60 transition-colors duration-150"
                  >
                    <LayoutDashboard className="size-4 text-muted-foreground" />
                    Acceder al Panel
                  </button>
                </div>

                <div className="border-t border-border py-1">
                  <button
                    onClick={() => { setDropdownOpen(false); authService.logout() }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-destructive hover:bg-destructive/10 transition-colors duration-150"
                  >
                    <LogOut className="size-4" />
                    Cerrar Sesión
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <Link
              to="/login"
              className={`text-sm font-medium transition-colors duration-200 hover:text-primary px-3 py-2 ${scrolled ? 'text-muted-foreground' : 'text-white/80'}`}
            >
              Iniciar Sesión
            </Link>
            <Link
              to="/register"
              className="text-sm font-bold bg-primary text-primary-foreground px-5 py-2.5 transition-all duration-150 hover:brightness-[0.87] active:brightness-[0.77] active:scale-[0.97]"
            >
              Registrarse
            </Link>
          </>
        )}
      </div>

      {/* Mobile toggle */}
      <button
        className="md:hidden z-10 p-2 cursor-pointer"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
      >
        {mobileOpen
          ? <X className={`size-6 ${scrolled ? 'text-foreground' : 'text-white'}`} />
          : <Menu className={`size-6 ${scrolled ? 'text-foreground' : 'text-white'}`} />
        }
      </button>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="absolute top-full left-0 right-0 bg-background border-b border-border p-6 flex flex-col gap-4 md:hidden">
          {NAV_LINKS.map((link) => (
            <button
              key={link.href}
              onClick={() => scrollToSection(link.href)}
              className="text-sm font-medium text-foreground hover:text-primary text-left cursor-pointer"
            >
              {link.label}
            </button>
          ))}
          <hr className="border-border" />
          <div className="flex flex-col gap-2">
            <ThemeToggle />
            {isLogged ? (
              <>
                <div className="flex items-center gap-3 py-2">
                  <div className="size-9 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
                    {initials}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground truncate max-w-[180px]">{userEmail}</p>
                    <p className="text-xs text-muted-foreground">{rolLabel[userRol ?? ''] ?? 'Usuario'}</p>
                  </div>
                </div>
                <button
                  onClick={() => { setMobileOpen(false); navigate(userHome) }}
                  className="flex items-center gap-3 py-2 text-sm text-foreground hover:text-primary"
                >
                  <LayoutDashboard className="size-4" /> Acceder al Panel
                </button>
                <button
                  onClick={() => { setMobileOpen(false); authService.logout() }}
                  className="flex items-center gap-3 py-2 text-sm text-destructive"
                >
                  <LogOut className="size-4" /> Cerrar Sesión
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm text-muted-foreground hover:text-foreground" onClick={() => setMobileOpen(false)}>
                  Iniciar Sesión
                </Link>
                <Link to="/register" className="text-sm font-bold bg-primary text-primary-foreground px-4 py-2 text-center" onClick={() => setMobileOpen(false)}>
                  Registrarse
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}
