import { ThemeToggle } from '@/components/theme-toggle'
import { Link } from 'react-router'

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Navbar */}
      <header className="h-14 border-b border-border flex items-center justify-between px-6">
        <div className="flex items-center gap-2">
          <div className="size-7 bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-xs font-mono">FF</span>
          </div>
          <span className="font-bold uppercase tracking-wider text-sm">Free-Flow</span>
        </div>
        <div className="flex items-center gap-4">
          <ThemeToggle />
          <Link
            to="/login"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-150"
          >
            Iniciar Sesión
          </Link>
          <Link
            to="/registro"
            className="text-sm font-bold bg-primary text-primary-foreground px-4 py-2 transition-all duration-150 hover:brightness-[0.87] active:brightness-[0.77] active:scale-[0.97]"
          >
            Registrarse
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="px-6 py-24 max-w-4xl mx-auto">
        <p className="text-sm font-mono text-primary uppercase tracking-widest mb-4">
          Peaje Inteligente
        </p>
        <h1 className="text-5xl font-bold tracking-tight leading-tight mb-6">
          Cobro vehicular sin detención.
          <br />
          <span className="text-muted-foreground">Sin barreras. Sin filas.</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mb-8">
          Plataforma de peaje free-flow con reconocimiento automático de placas,
          lectura de TAGs UHF RFID y cobro electrónico en tiempo real.
        </p>
        <div className="flex gap-4">
          <Link
            to="/registro"
            className="bg-primary text-primary-foreground px-6 py-3 font-bold text-sm uppercase tracking-wider transition-all duration-150 hover:brightness-[0.87] active:brightness-[0.77] active:scale-[0.97]"
          >
            Comenzar ahora
          </Link>
          <Link
            to="/login"
            className="border border-border px-6 py-3 text-sm uppercase tracking-wider transition-all duration-150 hover:bg-muted hover:text-foreground active:bg-muted/70 active:scale-[0.97]"
          >
            Ya tengo cuenta
          </Link>
        </div>
      </section>

      {/* Stats */}
      <section className="border-t border-border">
        <div className="max-w-4xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { value: '< 100ms', label: 'Latencia de detección' },
            { value: '99.2%', label: 'Precisión OCR' },
            { value: '24/7', label: 'Operación continua' },
          ].map((stat) => (
            <div key={stat.label} className="flex flex-col gap-1">
              <span className="text-3xl font-bold font-mono">{stat.value}</span>
              <span className="text-sm text-muted-foreground uppercase tracking-wider">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
