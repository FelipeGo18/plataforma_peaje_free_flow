import { Link } from 'react-router'

const QUICK_LINKS = [
  { label: 'Soluciones', href: '#soluciones' },
  { label: 'Cómo Funciona', href: '#como-funciona' },
  { label: 'Registrarse', href: '/registro' },
  { label: 'Iniciar Sesión', href: '/login' },
]

const SOLUTIONS_LINKS = [
  { label: 'Reconocimiento OCR', href: '#soluciones' },
  { label: 'RFID UHF', href: '#soluciones' },
  { label: 'Monitoreo 24/7', href: '#soluciones' },
  { label: 'Analytics', href: '#soluciones' },
]

export function Footer() {
  const scrollToSection = (href: string) => {
    if (href.startsWith('#')) {
      const el = document.getElementById(href.replace('#', ''))
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <footer className="bg-card border-t border-border">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="size-8 bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-xs font-mono">
                  FF
                </span>
              </div>
              <span className="font-bold uppercase tracking-wider text-sm text-foreground">
                Free-Flow
              </span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Plataforma de peaje electrónico free-flow con tecnología de
              reconocimiento automático de placas y RFID UHF.
            </p>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="text-sm font-bold text-foreground uppercase tracking-wider mb-4">
              Navegación
            </h4>
            <ul className="flex flex-col gap-2.5">
              {QUICK_LINKS.map((link) =>
                link.href.startsWith('#') ? (
                  <li key={link.label}>
                    <button
                      onClick={() => scrollToSection(link.href)}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200 cursor-pointer"
                    >
                      {link.label}
                    </button>
                  </li>
                ) : (
                  <li key={link.label}>
                    <Link
                      to={link.href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200"
                    >
                      {link.label}
                    </Link>
                  </li>
                )
              )}
            </ul>
          </div>

          {/* Solutions */}
          <div>
            <h4 className="text-sm font-bold text-foreground uppercase tracking-wider mb-4">
              Soluciones
            </h4>
            <ul className="flex flex-col gap-2.5">
              {SOLUTIONS_LINKS.map((link) => (
                <li key={link.label}>
                  <button
                    onClick={() => scrollToSection(link.href)}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200 cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-sm font-bold text-foreground uppercase tracking-wider mb-4">
              Contacto
            </h4>
            <ul className="flex flex-col gap-2.5">
              <li>
                <a
                  href="mailto:contacto@freeflow.co"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200"
                >
                  contacto@freeflow.co
                </a>
              </li>
              <li>
                <span className="text-sm text-muted-foreground">
                  Colombia
                </span>
              </li>
            </ul>

            {/* Social */}
            <div className="flex gap-3 mt-6">
              <a
                href="#"
                className="size-9 bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors duration-200"
                aria-label="LinkedIn"
              >
                <svg className="size-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                </svg>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-border">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col sm:flex-row justify-between items-center gap-3">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Free-Flow. Todos los derechos reservados.
          </p>
          <div className="flex gap-4">
            <a href="#" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              Política de privacidad
            </a>
            <a href="#" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              Términos de uso
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
