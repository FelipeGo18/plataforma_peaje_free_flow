import { useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { ShieldCheck, Car, Truck, Bus, Bike, CircleHelp } from 'lucide-react'

interface Deteccion {
  id: string
  portico_id: string
  placa: string
  monto: number
  timestamp: string
  estado: string
  tipo_vehiculo?: string | null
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

function VehiculoIcon({ tipo, className = '' }: { tipo: string | null | undefined; className?: string }) {
  const cls = `shrink-0 ${className}`
  const t = tipo?.toLowerCase() || ''
  
  if (t.includes('truck') || t.includes('camion')) return <Truck className={cls} />
  if (t.includes('bus')) return <Bus className={cls} />
  if (t.includes('moto') || t.includes('bike')) return <Bike className={cls} />
  return <Car className={cls} />
}

function ConfBadge({ v }: { v: string }) {
  const color = v === 'cobrado' ? 'bg-green-500/15 text-green-400 border-green-500/20'
    : v === 'infraccion' ? 'bg-red-500/15 text-red-400 border-red-500/20'
    : 'bg-yellow-500/15 text-yellow-400 border-yellow-500/20'
  return (
    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${color} uppercase`}>
      {v}
    </span>
  )
}

export function DetectionLog({ camaraId, maxItems = 15 }: DetectionLogProps) {
  const [detecciones, setDetecciones] = useState<Deteccion[]>([])
  const [loading, setLoading] = useState(true)
  const [totalHoy, setTotalHoy] = useState(0)
  const lastTsRef = useRef<string>("")

  // Carga inicial
  useEffect(() => {
    const load = async () => {
      const { data, count } = await supabase
        .from('transitos')
        .select('*', { count: 'exact' })
        .order('timestamp', { ascending: false })
        .limit(maxItems)

      setDetecciones(data ?? [])
      setTotalHoy(count ?? 0)
      if (data && data.length > 0) lastTsRef.current = data[0].timestamp
      setLoading(false)
    }
    load()
  }, [camaraId, maxItems])

  // Polling cada 3s + Realtime
  useEffect(() => {
    const fetchNuevas = async () => {
      const { data, count } = await supabase
        .from('transitos')
        .select('*', { count: 'exact' })
        .gt('timestamp', lastTsRef.current)
        .order('timestamp', { ascending: false })

      if (data && data.length > 0) {
        lastTsRef.current = data[0].timestamp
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
      .channel(`rt:transitos`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'transitos' },
        (payload) => {
          const nueva = payload.new as Deteccion
          if (nueva.timestamp <= lastTsRef.current) return
          lastTsRef.current = nueva.timestamp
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
                <ConfBadge v={latest.estado} />
              </div>
              <span className="text-[10px] text-muted-foreground mt-0.5 block">
                {latest.portico_id} · {formatTime(latest.timestamp)}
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
                <VehiculoIcon tipo={d.tipo_vehiculo} className="size-3.5 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <span className="font-mono font-bold text-sm text-foreground tracking-wider block">
                    {d.placa}
                  </span>
                  {d.tipo_vehiculo && (
                    <span className="text-[9px] text-muted-foreground uppercase">
                      {d.tipo_vehiculo}
                    </span>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <ConfBadge v={d.estado} />
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {formatTime(d.timestamp)}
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
