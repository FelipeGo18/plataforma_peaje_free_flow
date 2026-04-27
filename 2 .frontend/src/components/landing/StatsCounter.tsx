import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const STATS = [
  { value: 100, suffix: 'ms', prefix: '<', label: 'Latencia de detección' },
  { value: 99.2, suffix: '%', prefix: '', label: 'Precisión OCR' },
  { value: 24, suffix: '/7', prefix: '', label: 'Operación continua' },
  { value: 1, suffix: 'M+', prefix: '', label: 'Vehículos procesados' },
]

export function StatsCounter() {
  const sectionRef = useRef<HTMLDivElement>(null)
  const numberRefs = useRef<(HTMLSpanElement | null)[]>([])

  useEffect(() => {
    if (!sectionRef.current) return

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches

    numberRefs.current.forEach((el, i) => {
      if (!el) return

      const stat = STATS[i]

      if (prefersReducedMotion) {
        el.textContent = `${stat.prefix}${stat.value}${stat.suffix}`
        return
      }

      const obj = { val: 0 }

      gsap.to(obj, {
        val: stat.value,
        duration: 2,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 80%',
          toggleActions: 'play none none none',
        },
        onUpdate: () => {
          const formatted = stat.value % 1 !== 0
            ? obj.val.toFixed(1)
            : Math.round(obj.val).toString()
          el.textContent = `${stat.prefix}${formatted}${stat.suffix}`
        },
      })
    })
  }, [])

  return (
    <section ref={sectionRef} className="border-t border-b border-border bg-background">
      <div className="max-w-6xl mx-auto px-6 py-16 sm:py-20 grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-4">
        {STATS.map((stat, i) => (
          <div key={stat.label} className="flex flex-col gap-1.5 text-center">
            <span
              ref={(el) => { numberRefs.current[i] = el }}
              className="text-3xl sm:text-4xl lg:text-5xl font-bold font-mono text-primary"
            >
              {stat.prefix}0{stat.suffix}
            </span>
            <span className="text-xs sm:text-sm text-muted-foreground uppercase tracking-wider">
              {stat.label}
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
