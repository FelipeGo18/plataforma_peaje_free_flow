import { useState } from 'react'
import { LiveVideoPlayerHLS } from '@/components/LiveVideoPlayerHLS'
import { DetectionLog } from '@/components/DetectionLog'
import { Maximize2, X, Radio } from 'lucide-react'

const CAMERAS = [
  { id: 'camara1', label: 'Cámara 1 — Pórtico Principal' },
  // { id: 'camara2', label: 'Cámara 2 — Carril Sur' },
]

export function MonitoreoVivo() {
  const [expanded, setExpanded] = useState<string | null>(null)

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Monitoreo en Vivo</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Streaming en tiempo real con detección automática de placas
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-full">
          <Radio className="size-3 text-red-500 animate-pulse" />
          {CAMERAS.length} cámara{CAMERAS.length !== 1 ? 's' : ''} activa{CAMERAS.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Grid de cámaras — cada una con su log */}
      <div className="space-y-6">
        {CAMERAS.map((cam) => (
          <div key={cam.id} className="flex flex-col lg:flex-row lg:items-start gap-4">
            {/* Video — se ajusta a su aspect ratio, no se estira */}
            <div className="flex-1 min-w-0 bg-card border border-border rounded-xl overflow-hidden shadow-sm">
              <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-muted/30">
                <span className="text-xs font-semibold text-foreground">{cam.label}</span>
                <button
                  onClick={() => setExpanded(cam.id)}
                  className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  title="Pantalla completa"
                >
                  <Maximize2 className="size-3.5" />
                </button>
              </div>
              <div className="aspect-video">
                <LiveVideoPlayerHLS streamId={cam.id} className="w-full h-full" />
              </div>
            </div>

            {/* Log — altura fija equivalente al video 16:9 + header */}
            <div className="w-full lg:w-72 xl:w-80 shrink-0 lg:h-[calc(56.25%_*_1px)] flex flex-col" style={{ height: 'auto', maxHeight: '420px', minHeight: '300px' }}>
              <DetectionLog camaraId={cam.id} />
            </div>
          </div>
        ))}
      </div>

      {/* Modal pantalla completa */}
      {expanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
          onClick={() => setExpanded(null)}
        >
          <div
            className="relative w-full max-w-6xl rounded-xl overflow-hidden shadow-2xl flex flex-col lg:flex-row"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Video grande */}
            <div className="flex-1 min-w-0 bg-black">
              <div className="flex items-center justify-between px-4 py-2.5 bg-black/80">
                <span className="text-sm font-medium text-white">
                  {CAMERAS.find((c) => c.id === expanded)?.label}
                </span>
                <button
                  onClick={() => setExpanded(null)}
                  className="p-1.5 rounded-md hover:bg-white/10 text-white/70 hover:text-white transition-colors"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="aspect-video">
                <LiveVideoPlayerHLS streamId={expanded} className="w-full h-full" />
              </div>
            </div>

            {/* Log en el modal también */}
            <div className="w-full lg:w-80 shrink-0 max-h-[60vh] lg:max-h-none">
              <DetectionLog camaraId={expanded} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

