import { useEffect, useRef } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'

/**
 * Initializes Lenis smooth scrolling and syncs it with GSAP's ticker.
 * Call once at the top-level landing page component.
 */
export function useLenis() {
  const lenisRef = useRef<Lenis | null>(null)

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      touchMultiplier: 2,
    })

    lenisRef.current = lenis

    // Sync Lenis with GSAP ticker for ScrollTrigger compatibility
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000)
    })
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(lenis.raf as unknown as gsap.TickerCallback)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  return lenisRef
}
