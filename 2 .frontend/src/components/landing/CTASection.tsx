import { Link } from 'react-router'
import { useGsapReveal } from '@/hooks/useGsapReveal'
import highwayAerial from '@/assets/landing/highway-aerial.avif'

export function CTASection() {
  const contentRef = useGsapReveal<HTMLDivElement>({ stagger: 0.12, y: 30 })

  return (
    <section id="contacto" className="cta-section">
      <div
        className="cta-bg"
        style={{ backgroundImage: `url(${highwayAerial})` }}
      />
      <div className="cta-overlay" />
      <div ref={contentRef} className="cta-content">
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="h-px w-8 bg-primary"></div>
          <span className="text-sm font-medium text-white/90 tracking-wider uppercase">Da el paso</span>
          <div className="h-px w-8 bg-primary"></div>
        </div>
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-tight mb-6">
          Únete al futuro del
          <br />
          peaje inteligente
        </h2>
        <p className="text-base sm:text-lg text-white/60 mb-10 max-w-md mx-auto leading-relaxed">
          Regístrate para gestionar tus peajes, consultar tus recorridos y
          pagar sin detenerte.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link
            to="/register"
            className="bg-primary text-primary-foreground px-8 py-3.5 font-bold text-sm uppercase tracking-wider transition-all duration-150 hover:brightness-[0.87] active:brightness-[0.77] active:scale-[0.97]"
          >
            Registrarse gratis
          </Link>
          <a
            href="mailto:contacto@freeflow.co"
            className="border border-white/30 text-white px-8 py-3.5 text-sm uppercase tracking-wider transition-all duration-150 hover:bg-white/10 active:bg-white/5 active:scale-[0.97]"
          >
            Contáctanos
          </a>
        </div>
      </div>
    </section>
  )
}
