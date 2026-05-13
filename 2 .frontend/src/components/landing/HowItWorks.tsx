import { useGsapReveal } from '@/hooks/useGsapReveal'
import { ScanLine, Radio, CreditCard } from 'lucide-react'
import ocrScan from '@/assets/landing/ocr-scan.avif'

const STEPS = [
  {
    icon: ScanLine,
    title: 'Detección automática',
    description:
      'El vehículo pasa bajo el pórtico a velocidad normal. Nuestras cámaras de alta resolución capturan la placa y el TAG RFID en milisegundos.',
  },
  {
    icon: Radio,
    title: 'Identificación y clasificación',
    description:
      'Algoritmos de visión por computador procesan la imagen OCR y validan contra la base de datos vehicular. Clasificación por tipo, eje y categoría tarifaria.',
  },
  {
    icon: CreditCard,
    title: 'Cobro electrónico',
    description:
      'El monto se debita automáticamente de la cuenta del usuario. Notificación instantánea. Sin detenerse, sin efectivo, sin esperas.',
  },
]

export function HowItWorks() {
  const containerRef = useGsapReveal<HTMLDivElement>({ stagger: 0.1, y: 30 })

  return (
    <section
      id="como-funciona"
      className="py-20 sm:py-28 bg-background"
    >
      <div className="max-w-7xl mx-auto px-6">
        {/* Section header */}
        <div className="mb-16">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-px w-8 bg-primary"></div>
            <span className="text-sm font-medium text-primary tracking-wider uppercase">Proceso</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-foreground">
            ¿Cómo funciona?
          </h2>
        </div>

        {/* Content: steps + photo */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Steps */}
          <div ref={containerRef} className="flex flex-col gap-8">
            {STEPS.map((step, i) => (
              <div key={i} className="flex gap-5">
                <div className="flex-shrink-0 w-12 h-12 bg-primary/10 flex items-center justify-center">
                  <step.icon className="size-6 text-primary" />
                </div>
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-xs font-mono text-primary font-bold">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <h3 className="text-lg font-bold text-foreground">
                      {step.title}
                    </h3>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Photo */}
          <div className="relative overflow-hidden aspect-[4/3] lg:aspect-auto lg:h-full min-h-[300px]">
            <img
              src={ocrScan}
              alt="Sistema de reconocimiento automático de placas en acción"
              className="w-full h-full object-cover"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background/40 to-transparent" />
          </div>
        </div>
      </div>
    </section>
  )
}
