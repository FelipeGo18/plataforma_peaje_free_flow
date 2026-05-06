import { Link } from 'react-router'
import { Mail } from 'lucide-react'

// Brand icons were removed in Lucide 1.0. Defining custom SVG components.
const Github = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
)

const Linkedin = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
)

const Instagram = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
)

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
  const socialLinks = {
    linkedin: import.meta.env.VITE_SOCIAL_LINKEDIN || '#',
    github: import.meta.env.VITE_SOCIAL_GITHUB || '#',
    instagram: import.meta.env.VITE_SOCIAL_INSTAGRAM || '#',
  }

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
                href={socialLinks.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="size-9 bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors duration-200"
                aria-label="LinkedIn"
              >
                <Linkedin className="size-4" />
              </a>
              <a
                href={socialLinks.github}
                target="_blank"
                rel="noopener noreferrer"
                className="size-9 bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors duration-200"
                aria-label="GitHub"
              >
                <Github className="size-4" />
              </a>
              <a
                href={socialLinks.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="size-9 bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors duration-200"
                aria-label="Instagram"
              >
                <Instagram className="size-4" />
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
