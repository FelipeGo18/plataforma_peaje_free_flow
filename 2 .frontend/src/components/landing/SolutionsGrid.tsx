import { useGsapReveal } from '@/hooks/useGsapReveal'
import { ScanLine, Radio, MonitorDot, BarChart3 } from 'lucide-react'

import ocrScan from '@/assets/landing/ocr-scan.avif'
import rfidTag from '@/assets/landing/rfid-tag.avif'
import controlRoom from '@/assets/landing/control-room.avif'
import heroGantry from '@/assets/landing/hero-toll-gantry.avif'

const SOLUTIONS = [
  {
    icon: ScanLine,
    title: 'Reconocimiento OCR',
    description: 'Lectura automática de placas vehiculares con IA de última generación.',
    image: ocrScan,
    className: 'md:col-span-2 md:row-span-2',
  },
  {
    icon: Radio,
    title: 'RFID UHF',
    description: 'TAGs de largo alcance para identificación instantánea sin contacto.',
    image: rfidTag,
    className: 'md:col-span-1',
  },
  {
    icon: MonitorDot,
    title: 'Monitoreo en vivo',
    description: 'Centro de control con dashboards en tiempo real y alertas inteligentes.',
    image: controlRoom,
    className: 'md:col-span-1',
  },
  {
    icon: BarChart3,
    title: 'Analytics y reportes',
    description: 'Análisis de tráfico, recaudo y rendimiento operacional por corredor.',
    image: heroGantry,
    className: 'md:col-span-2',
  },
]

export function SolutionsGrid() {
  const gridRef = useGsapReveal<HTMLDivElement>({ stagger: 0.08, y: 30 })

  return (
    <section id="soluciones" className="py-20 sm:py-28 bg-muted/30">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section header */}
        <div className="mb-16">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-px w-8 bg-primary"></div>
            <span className="text-sm font-medium text-primary tracking-wider uppercase">Tecnología</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-foreground">
            Nuestras soluciones
          </h2>
        </div>

        {/* Bento grid */}
        <div
          ref={gridRef}
          className="grid grid-cols-1 md:grid-cols-4 gap-4"
        >
          {SOLUTIONS.map((sol, i) => (
            <div
              key={i}
              className={`solutions-card ${sol.className}`}
            >
              <div
                className="solutions-card-bg"
                style={{ backgroundImage: `url(${sol.image})` }}
              />
              <div className="solutions-card-overlay" />
              <div className="solutions-card-content">
                <sol.icon className="size-5 text-primary mb-3" />
                <h3 className="text-lg font-bold text-white mb-1">
                  {sol.title}
                </h3>
                <p className="text-sm text-white/60 leading-relaxed">
                  {sol.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
