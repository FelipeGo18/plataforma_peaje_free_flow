import { useEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useLenis } from '@/hooks/useLenis'

// Import landing-specific styles
import '@/styles/landing.css'

// Landing sections
import { LandingNavbar } from '@/components/landing/LandingNavbar'
import { HeroSection } from '@/components/landing/HeroSection'
import { StatsCounter } from '@/components/landing/StatsCounter'
import { PhotoCarousel } from '@/components/landing/PhotoCarousel'
import { HowItWorks } from '@/components/landing/HowItWorks'
import { FullWidthPhoto } from '@/components/landing/FullWidthPhoto'
import { SolutionsGrid } from '@/components/landing/SolutionsGrid'
import { CTASection } from '@/components/landing/CTASection'
import { Footer } from '@/components/landing/Footer'

gsap.registerPlugin(ScrollTrigger)

export function LandingPage() {
  // Initialize Lenis smooth scrolling
  useLenis()

  // Refresh ScrollTrigger after all content is loaded
  useEffect(() => {
    const timer = setTimeout(() => {
      ScrollTrigger.refresh()
    }, 500)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="relative">
      <LandingNavbar />
      <main>
        <HeroSection />
        <StatsCounter />
        <PhotoCarousel />
        <HowItWorks />
        <FullWidthPhoto />
        <SolutionsGrid />
        <CTASection />
      </main>
      <Footer />
    </div>
  )
}
