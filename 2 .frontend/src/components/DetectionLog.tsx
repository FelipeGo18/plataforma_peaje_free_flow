import { useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { ShieldCheck, Car, Truck, Bus, Bike, CircleHelp } from 'lucide-react'

interface Deteccion {
  id: number
  camara_id: string
  placa: string
  confianza: number | null
  frame_ts: string
  tipo_vehiculo: string | null
}

interface DetectionLogProps {
  camaraId: string
  maxItems?: number
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function VehiculoIcon({ tipo, className = '' }: { tipo: string | null; className?: string }) {
  const cls = `shrink-0 ${className}`
  switch (tipo) {
    case 'Carro':     return <Car  className={cls} />
    case 'Camión':    return <Truck className={cls} />
    case 'Bus':       return <Bus  className={cls} />
    case 'Moto':      return <Bike className={cls} />
    default:          return <CircleHelp className={cls} />
  }
}

export function DetectionLog({ camaraId, maxItems = 15 }: DetectionLogProps) {
  const [detecciones, setDetecciones] = useState<Deteccion[]>([])
  const [loading, setLoading] = useState(true)
  const [totalHoy, setTotalHoy] = useState(0)
  const lastIdRef = useRef(0)

  // Carga inicial
  useEffect(() => {
    const load = async () => {
      const { data, count } = await supabase
        .from('detecciones')
        .select('*', { count: 'exact' })
        .eq('camara_id', camaraId)
        .order('frame_ts', { ascending: false })
        .limit(maxItems)

      setDetecciones(data ?? [])
      setTotalHoy(count ?? 0)
      if (data && data.length > 0) lastIdRef.current = data[0].id
      setLoading(false)
    }
    load()
  }, [camaraId, maxItems])

  // Polling cada 3s + Realtime
  useEffect(() => {
    const fetchNuevas = async () => {
      const { data, count } = await supabase
        .from('detecciones')
        .select('*', { count: 'exact' })
        .eq('camara_id', camaraId)
        .gt('id', lastIdRef.current)
        .order('frame_ts', { ascending: false })

      if (data && data.length > 0) {
        lastIdRef.current = data[0].id
        setTotalHoy(count ?? 0)
        setDetecciones((prev) => {
          const ids = new Set(prev.map((d) => d.id))
          const nuevas = data.filter((d) => !ids.has(d.id))
          return nuevas.length > 0 ? [...nuevas, ...prev].slice(0, maxItems) : prev
        })
      }
    }

    const interval = setInterval(fetchNuevas, 3000)

    const channel = supabase
      .channel(`rt:detecciones:${camaraId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'detecciones', filter: `camara_id=eq.${camaraId}` },
        (payload) => {
          const nueva = payload.new as Deteccion
          if (nueva.id <= lastIdRef.current) return
          lastIdRef.current = nueva.id
          setTotalHoy((n) => n + 1)
          setDetecciones((prev) => {
            if (prev.some((d) => d.id === nueva.id)) return prev
            return [nueva, ...prev].slice(0, maxItems)
          })
        },
      )
      .subscribe()

    return () => { clearInterval(interval); supabase.removeChannel(channel) }
  }, [camaraId, maxItems])

  const latest = detecciones[0]

  return (
    <div className="flex flex-col h-full bg-card border border-border rounded-lg overflow-hidden">

      {/* ── Header ── */}
      <div className="px-3 py-2.5 border-b border-border bg-muted/30 shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="size-4 text-primary" />
            <span className="text-xs font-bold uppercase tracking-tight text-foreground">
              Historial de Detecciones
            </span>
          </div>
          <span className="text-[10px] font-medium text-muted-foreground bg-muted/50 px-2 py-0.5 rounded">
            {totalHoy} hoy
          </span>
        </div>

        {/* Última detección destacada */}
        {latest ? (
          <div className="flex items-center gap-3 p-3 rounded-md bg-accent/40 border border-border">
            <VehiculoIcon tipo={latest.tipo_vehiculo} className="size-5 text-foreground/70" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="font-sans font-bold text-lg text-foreground tracking-tight leading-none">
                  {latest.placa}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {formatTime(latest.frame_ts)}
                </span>
              </div>
              <span className="text-[10px] font-medium text-muted-foreground mt-1 block uppercase">
                {latest.tipo_vehiculo ?? 'Vehículo'}
              </span>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 p-2 rounded-md bg-muted/20 text-muted-foreground">
            <ShieldCheck className="size-4" />
            <span className="text-xs">Esperando detecciones...</span>
          </div>
        )}
      </div>

      {/* ── Lista de historial (últimas N) ── */}
      <div className="flex-1 overflow-y-auto min-h-0 custom-scrollbar">
        {loading ? (
          <div className="flex justify-center items-center h-full">
            <p className="text-xs text-muted-foreground animate-pulse">Cargando...</p>
          </div>
        ) : detecciones.length <= 1 ? (
          <div className="flex flex-col items-center justify-center h-full p-4 text-center opacity-40">
             <Car className="size-8 mb-2" />
             <p className="text-[10px]">No hay detecciones recientes</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {detecciones.slice(1).map((d) => (
              <div
                key={d.id}
                className="flex items-center gap-3 px-3 py-2.5 hover:bg-muted/50 transition-colors"
              >
                <VehiculoIcon tipo={d.tipo_vehiculo} className="size-4 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <span className="font-sans font-semibold text-sm text-foreground tracking-tight">
                    {d.placa}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[10px] font-medium text-muted-foreground">
                    {formatTime(d.frame_ts)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Footer con contador visible ── */}
      {detecciones.length > 0 && (
        <div className="px-3 py-2 border-t border-border bg-muted/20 shrink-0">
          <p className="text-[10px] text-muted-foreground text-center font-medium">
            Mostrando las últimas {detecciones.length} detecciones
          </p>
        </div>
      )}
    </div>
  )
}
