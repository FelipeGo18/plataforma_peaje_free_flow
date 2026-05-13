import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import controlRoom from '@/assets/landing/control-room.avif'

gsap.registerPlugin(ScrollTrigger)

export function FullWidthPhoto() {
  const imgRef = useRef<HTMLImageElement>(null)
  const textRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    if (prefersReducedMotion) return

    // Parallax on image
    if (imgRef.current) {
      gsap.to(imgRef.current, {
        yPercent: 15,
        ease: 'none',
        scrollTrigger: {
          trigger: imgRef.current.parentElement,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      })
    }

    // Reveal text
    if (textRef.current) {
      gsap.fromTo(
        textRef.current.children,
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.1,
          ease: 'cubic-bezier(0.23, 1, 0.32, 1)',
          scrollTrigger: {
            trigger: textRef.current,
            start: 'top 80%',
            toggleActions: 'play none none none',
          },
        }
      )
    }
  }, [])

  return (
    <section className="full-photo-section">
      <img
        ref={imgRef}
        src={controlRoom}
        alt="Centro de control y monitoreo de operaciones de peaje"
        loading="lazy"
        className="scale-110"
      />
      <div className="full-photo-overlay">
        <div ref={textRef} className="max-w-lg full-photo-text-container">
          <div className="flex items-center gap-3 mb-5">
            <div className="h-px w-8 bg-primary"></div>
            <span className="text-sm font-medium text-white/90 tracking-wider uppercase">Centro de operaciones</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-tight mb-4">
            Monitoreo 24/7 con
            <br />
            inteligencia artificial
          </h2>
          <p className="text-base text-white/60 leading-relaxed">
            Supervisión en tiempo real de todos los pórticos, alertas
            automatizadas y análisis predictivo para una operación eficiente.
          </p>
        </div>
      </div>
    </section>
  )
}
