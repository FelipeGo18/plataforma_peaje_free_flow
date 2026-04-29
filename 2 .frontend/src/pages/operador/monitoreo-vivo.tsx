import { LiveVideoPlayerHLS } from '@/components/LiveVideoPlayerHLS'

export function MonitoreoVivo() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Monitoreo en Vivo</h1>
        <p className="text-muted-foreground">
          Video streaming en tiempo real desde la cámara de tránsito
        </p>
      </div>
      
      <div className="grid gap-6">
        <LiveVideoPlayerHLS streamId="camara1" className="w-full aspect-video rounded-lg" />
      </div>
    </div>
  )
}
