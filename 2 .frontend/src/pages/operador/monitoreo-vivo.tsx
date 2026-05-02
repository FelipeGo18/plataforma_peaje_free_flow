import { useState } from 'react'
import { LiveVideoPlayerHLS } from '@/components/LiveVideoPlayerHLS'
import { Maximize2, X, Radio } from 'lucide-react'

const CAMERAS = [
  { id: 'camara1', label: 'Cámara 1 — Pórtico Principal' },
  // Agrega más cámaras aquí cuando las tengas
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
            Streaming en tiempo real desde las cámaras del pórtico
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-full">
          <Radio className="size-3 text-red-500 animate-pulse" />
          {CAMERAS.length} cámara{CAMERAS.length !== 1 ? 's' : ''} activa{CAMERAS.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Grid de cámaras */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {CAMERAS.map((cam) => (
          <div
            key={cam.id}
            className="group relative bg-card border border-border rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200"
          >
            {/* Video compacto */}
            <div className="aspect-video">
              <LiveVideoPlayerHLS streamId={cam.id} className="w-full h-full" />
            </div>

            {/* Footer de la card */}
            <div className="flex items-center justify-between px-3 py-2 bg-card border-t border-border">
              <span className="text-xs font-medium text-foreground truncate">{cam.label}</span>
              <button
                onClick={() => setExpanded(cam.id)}
                className="ml-2 shrink-0 p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                title="Ver en pantalla completa"
              >
                <Maximize2 className="size-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal / Lightbox de pantalla completa */}
      {expanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
          onClick={() => setExpanded(null)}
        >
          <div
            className="relative w-full max-w-5xl rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Barra superior del modal */}
            <div className="flex items-center justify-between px-4 py-2.5 bg-black/80 backdrop-blur-sm">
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

            {/* Video expandido */}
            <div className="aspect-video bg-black">
              <LiveVideoPlayerHLS streamId={expanded} className="w-full h-full" />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
