import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { gsap } from 'gsap'
import { ChevronDown } from 'lucide-react'
import heroImage from '@/assets/landing/hero-toll-gantry.avif'

export function HeroSection() {
  const contentRef = useRef<HTMLDivElement>(null)
  const bgRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches

    if (prefersReducedMotion || !contentRef.current) return

    const tl = gsap.timeline({ defaults: { ease: 'cubic-bezier(0.23, 1, 0.32, 1)' } })

    tl.fromTo(
      contentRef.current.querySelectorAll('.hero-animate'),
      { y: 50, opacity: 0 },
      { y: 0, opacity: 1, duration: 1, stagger: 0.12 }
    )

    // Subtle parallax on hero bg
    if (bgRef.current) {
      gsap.to(bgRef.current, {
        yPercent: 20,
        ease: 'none',
        scrollTrigger: {
          trigger: bgRef.current.parentElement,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      })
    }
  }, [])

  return (
    <section className="hero-section">
      <div
        ref={bgRef}
        className="hero-bg"
        style={{ backgroundImage: `url(${heroImage})` }}
      />
      <div className="hero-overlay" />

      <div ref={contentRef} className="hero-content">
        <div className="hero-animate flex items-center gap-3 mb-6 opacity-0">
          <div className="h-px w-8 bg-primary"></div>
          <span className="text-sm font-medium text-white/90 tracking-wider uppercase">Sistema de Peaje Free-Flow</span>
        </div>
        <h1 className="hero-animate text-4xl sm:text-5xl lg:text-7xl font-bold tracking-tight leading-[1.08] mb-6 text-white opacity-0">
          El peaje que no
          <br />
          detiene el tráfico.
        </h1>
        <p className="hero-animate text-base sm:text-lg text-white/70 max-w-xl mb-10 leading-relaxed opacity-0">
          Reconocimiento automático de placas, lectura de TAGs UHF RFID y cobro
          electrónico en tiempo real. Sin barreras. Sin filas. Sin fricciones.
        </p>
        <div className="hero-animate flex flex-wrap gap-4 opacity-0">
          <Link
            to="/register"
            className="bg-primary text-primary-foreground px-8 py-3.5 font-bold text-sm uppercase tracking-wider transition-all duration-150 hover:brightness-[0.87] active:brightness-[0.77] active:scale-[0.97]"
          >
            Comenzar ahora
          </Link>
          <Link
            to="/login"
            className="border border-white/30 text-white px-8 py-3.5 text-sm uppercase tracking-wider transition-all duration-150 hover:bg-white/10 active:bg-white/5 active:scale-[0.97]"
          >
            Ya tengo cuenta
          </Link>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 scroll-indicator">
        <ChevronDown className="size-6 text-white/60" />
      </div>
    </section>
  )
}
