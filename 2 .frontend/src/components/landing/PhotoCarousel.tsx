import { useState, useEffect, useCallback, useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import highwayNight from '@/assets/landing/highway-night.avif'
import ocrScan from '@/assets/landing/ocr-scan.avif'
import rfidTag from '@/assets/landing/rfid-tag.avif'
import highwayAerial from '@/assets/landing/highway-aerial.avif'

interface Slide {
  image: string
  title: string
  subtitle: string
  objectPosition?: string
}

const SLIDES: Slide[] = [
  {
    image: highwayNight,
    title: 'Operación nocturna sin interrupciones',
    subtitle: 'Detección 24/7 con cámaras de alta sensibilidad',
  },
  {
    image: ocrScan,
    title: 'Reconocimiento automático de placas',
    subtitle: 'OCR con precisión superior al 99% en condiciones reales',
  },
  {
    image: rfidTag,
    title: 'Lectura RFID de largo alcance',
    subtitle: 'TAGs UHF que se leen a velocidades de autopista',
  },
  {
    image: highwayAerial,
    title: 'Infraestructura para el futuro',
    subtitle: 'Pórticos inteligentes que reemplazan casetas tradicionales',
    objectPosition: 'bottom',
  },
]

const AUTOPLAY_MS = 5000

export function PhotoCarousel() {
  const [current, setCurrent] = useState(0)
  const [paused, setPaused] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const goTo = useCallback((index: number) => {
    setCurrent((index + SLIDES.length) % SLIDES.length)
  }, [])

  const next = useCallback(() => goTo(current + 1), [current, goTo])
  const prev = useCallback(() => goTo(current - 1), [current, goTo])

  useEffect(() => {
    if (paused) return
    intervalRef.current = setInterval(next, AUTOPLAY_MS)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [next, paused])

  return (
    <section
      className="carousel-container"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Galería de infraestructura de peaje"
    >
      <div
        className="carousel-track"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        {SLIDES.map((slide, i) => (
          <div
            key={i}
            className="carousel-slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} de ${SLIDES.length}: ${slide.title}`}
          >
            <img
              src={slide.image}
              alt={slide.title}
              loading={i === 0 ? 'eager' : 'lazy'}
              style={{ objectPosition: slide.objectPosition || 'center' }}
            />
            <div className="carousel-slide-overlay" />
            <div className="absolute bottom-8 left-8 sm:bottom-12 sm:left-12 z-10 max-w-lg carousel-text-container">
              <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white mb-2 leading-tight">
                {slide.title}
              </h3>
              <p className="text-sm sm:text-base text-white/70">
                {slide.subtitle}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Arrows */}
      <button
        className="carousel-arrow left"
        onClick={prev}
        aria-label="Foto anterior"
      >
        <ChevronLeft className="size-5" />
      </button>
      <button
        className="carousel-arrow right"
        onClick={next}
        aria-label="Foto siguiente"
      >
        <ChevronRight className="size-5" />
      </button>

      {/* Dots */}
      <div className="carousel-dots">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            className={`carousel-dot ${i === current ? 'active' : ''}`}
            onClick={() => goTo(i)}
            aria-label={`Ir a foto ${i + 1}`}
          />
        ))}
      </div>
    </section>
  )
}
