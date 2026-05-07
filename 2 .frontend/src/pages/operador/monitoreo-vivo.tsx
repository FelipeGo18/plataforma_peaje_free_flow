import { useState } from 'react'
import { LiveVideoPlayerHLS } from '@/components/LiveVideoPlayerHLS'
import { DetectionLog } from '@/components/DetectionLog'
import { Maximize2, X, MonitorPlay } from 'lucide-react'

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
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Monitoreo en Vivo</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Visualización de flujos de video y registro de eventos en tiempo real.
          </p>
        </div>
        <div className="flex items-center gap-2.5 px-3 py-1.5 rounded border border-border bg-card shadow-sm">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-foreground/80 uppercase tracking-tight">
            <div className="size-2 rounded-full bg-primary" />
            {CAMERAS.length} {CAMERAS.length === 1 ? 'Flujo Activo' : 'Flujos Activos'}
          </div>
        </div>
      </div>

      {/* Grid de cámaras — cada una con su log */}
      <div className="space-y-6">
        {CAMERAS.map((cam) => (
          <div key={cam.id} className="flex flex-col lg:flex-row lg:items-start gap-4">
            {/* Video — se ajusta a su aspect ratio, no se estira */}
            <div className="flex-1 min-w-0 bg-card border border-border rounded-lg overflow-hidden shadow-sm">
              <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-muted/30">
                <div className="flex items-center gap-2">
                   <MonitorPlay className="size-3.5 text-primary" />
                   <span className="text-xs font-bold text-foreground uppercase tracking-tight">{cam.label}</span>
                </div>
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
            <div className="w-full lg:w-72 xl:w-80 shrink-0 flex flex-col" style={{ height: 'auto', maxHeight: '450px', minHeight: '300px' }}>
              <DetectionLog camaraId={cam.id} />
            </div>
          </div>
        ))}
      </div>

      {/* Modal pantalla completa */}
      {expanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-sm p-4"
          onClick={() => setExpanded(null)}
        >
          <div
            className="relative w-full max-w-6xl rounded-lg border border-border bg-card overflow-hidden shadow-2xl flex flex-col lg:flex-row"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Video grande */}
            <div className="flex-1 min-w-0 bg-black">
              <div className="flex items-center justify-between px-4 py-2.5 bg-background border-b border-border">
                <div className="flex items-center gap-2">
                   <MonitorPlay className="size-4 text-primary" />
                   <span className="text-sm font-bold text-foreground uppercase tracking-tight">
                     {CAMERAS.find((c) => c.id === expanded)?.label}
                   </span>
                </div>
                <button
                  onClick={() => setExpanded(null)}
                  className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors border border-border"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="aspect-video">
                <LiveVideoPlayerHLS streamId={expanded} className="w-full h-full" />
              </div>
            </div>

            {/* Log en el modal también */}
            <div className="w-full lg:w-80 shrink-0 max-h-[60vh] lg:max-h-none border-l border-border">
              <DetectionLog camaraId={expanded} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

