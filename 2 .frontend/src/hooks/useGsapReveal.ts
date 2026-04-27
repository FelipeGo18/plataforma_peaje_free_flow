import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

interface RevealOptions {
  /** Starting Y offset in px (default 40) */
  y?: number
  /** Starting opacity (default 0) */
  opacity?: number
  /** Animation duration (default 0.8) */
  duration?: number
  /** Stagger between children (default 0). If > 0, animates children instead of container. */
  stagger?: number
  /** Delay before start (default 0) */
  delay?: number
  /** ScrollTrigger start position (default "top 85%") */
  start?: string
  /** Whether to only trigger once (default true) */
  once?: boolean
}

/**
 * Reusable hook for scroll-triggered reveal animations.
 * Attach the returned ref to the container element.
 */
export function useGsapReveal<T extends HTMLElement = HTMLDivElement>(
  options: RevealOptions = {}
) {
  const ref = useRef<T>(null)
  const {
    y = 40,
    opacity = 0,
    duration = 0.8,
    stagger = 0,
    delay = 0,
    start = 'top 85%',
    once = true,
  } = options

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches

    if (prefersReducedMotion) {
      // Just make visible without animation
      gsap.set(stagger > 0 ? el.children : el, { opacity: 1, y: 0 })
      return
    }

    const targets = stagger > 0 ? el.children : el

    gsap.fromTo(
      targets,
      { y, opacity, scale: 0.98 },
      {
        y: 0,
        opacity: 1,
        scale: 1,
        duration,
        stagger,
        delay,
        ease: 'cubic-bezier(0.23, 1, 0.32, 1)',
        scrollTrigger: {
          trigger: el,
          start,
          toggleActions: once
            ? 'play none none none'
            : 'play none none reverse',
        },
      }
    )

    return () => {
      ScrollTrigger.getAll().forEach((st) => {
        if (st.trigger === el) st.kill()
      })
    }
  }, [y, opacity, duration, stagger, delay, start, once])

  return ref
}
