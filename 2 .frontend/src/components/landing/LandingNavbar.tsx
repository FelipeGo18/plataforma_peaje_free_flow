import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ThemeToggle } from '@/components/theme-toggle'
import { Menu, X, LogOut } from 'lucide-react'
import { authService } from '@/lib/auth'
import { NativeAvatarWithName } from '@/components/uitripled/native-avatar-with-name-shadcnui'

const NAV_LINKS = [
  { label: 'Soluciones', href: '#soluciones' },
  { label: 'Cómo Funciona', href: '#como-funciona' },
  { label: 'Contacto', href: '#contacto' },
]

export function LandingNavbar() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [isLogged, setIsLogged] = useState(false)
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 60)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    
    // Check auth status
    setIsLogged(!!authService.getToken())
    
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToSection = (href: string) => {
    setMobileOpen(false)
    const id = href.replace('#', '')
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <nav
      ref={navRef}
      className={`landing-nav ${scrolled ? 'scrolled' : ''}`}
    >
      {/* Logo */}
      <Link to="/" className="flex items-center gap-2.5 z-10">
        <div className="size-8 bg-primary flex items-center justify-center">
          <span className="text-primary-foreground font-bold text-xs font-mono">
            FF
          </span>
        </div>
        <span
          className={`font-bold uppercase tracking-wider text-sm transition-colors duration-300 ${
            scrolled ? 'text-foreground' : 'text-white'
          }`}
        >
          Free-Flow
        </span>
      </Link>

      {/* Desktop links */}
      <div className="hidden md:flex items-center gap-8">
        {NAV_LINKS.map((link) => (
          <button
            key={link.href}
            onClick={() => scrollToSection(link.href)}
            className={`text-sm font-medium transition-colors duration-200 hover:text-primary cursor-pointer ${
              scrolled ? 'text-muted-foreground' : 'text-white/80'
            }`}
          >
            {link.label}
          </button>
        ))}
      </div>

      {/* Desktop actions */}
      <div className="hidden md:flex items-center gap-3">
        <ThemeToggle />
        {isLogged ? (
          <>
            <Link to="/sysadmin" className="ml-2">
              <NativeAvatarWithName
                name="Felipe Admin"
                fallback="FA"
                size="sm"
                direction="bottom"
              />
            </Link>
            <button
              onClick={() => authService.logout()}
              className={`text-sm font-medium transition-colors duration-200 hover:text-primary px-3 py-2 flex items-center gap-2 ${
                scrolled ? 'text-muted-foreground' : 'text-white/80'
              }`}
            >
              <LogOut className="size-4" />
              Cerrar Sesión
            </button>
          </>
        ) : (
          <>
            <Link
              to="/login"
              className={`text-sm font-medium transition-colors duration-200 hover:text-primary px-3 py-2 ${
                scrolled ? 'text-muted-foreground' : 'text-white/80'
              }`}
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
        {mobileOpen ? (
          <X className={`size-6 ${scrolled ? 'text-foreground' : 'text-white'}`} />
        ) : (
          <Menu className={`size-6 ${scrolled ? 'text-foreground' : 'text-white'}`} />
        )}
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
          <div className="flex items-center gap-3">
            <ThemeToggle />
            {isLogged ? (
              <>
                <Link to="/sysadmin" onClick={() => setMobileOpen(false)}>
                  <NativeAvatarWithName
                    name="Felipe Admin"
                    fallback="FA"
                    size="sm"
                    direction="bottom"
                  />
                </Link>
                <button
                  onClick={() => authService.logout()}
                  className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-2"
                >
                  <LogOut className="size-4" />
                  Cerrar Sesión
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm text-muted-foreground hover:text-foreground"
                  onClick={() => setMobileOpen(false)}
                >
                  Iniciar Sesión
                </Link>
                <Link
                  to="/register"
                  className="text-sm font-bold bg-primary text-primary-foreground px-4 py-2"
                  onClick={() => setMobileOpen(false)}
                >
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
