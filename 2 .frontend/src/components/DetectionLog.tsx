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

function ConfBadge({ v }: { v: number }) {
  const color =
    v >= 75 ? 'bg-green-500/15 text-green-400 border-green-500/20'
    : v >= 55 ? 'bg-yellow-500/15 text-yellow-400 border-yellow-500/20'
    : 'bg-red-500/15 text-red-400 border-red-500/20'
  return (
    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${color}`}>
      {v.toFixed(0)}%
    </span>
  )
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
    <div className="flex flex-col h-full bg-card border border-border rounded-xl overflow-hidden">

      {/* ── Header ── */}
      <div className="px-3 py-2.5 border-b border-border bg-muted/20 shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-primary" />
            <span className="text-xs font-bold tracking-widest uppercase text-foreground">
              Detecciones
            </span>
          </div>
          <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
            {totalHoy} hoy
          </span>
        </div>

        {/* Última detección destacada */}
        {latest ? (
          <div className="flex items-center gap-2 p-2 rounded-lg bg-primary/8 border border-primary/15">
            <VehiculoIcon tipo={latest.tipo_vehiculo} className="size-4 text-primary" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono font-black text-base text-primary tracking-widest leading-none">
                  {latest.placa}
                </span>
                {latest.confianza != null && <ConfBadge v={latest.confianza} />}
              </div>
              <span className="text-[10px] text-muted-foreground mt-0.5 block">
                {latest.tipo_vehiculo ?? 'Vehículo'} · {formatTime(latest.frame_ts)}
              </span>
            </div>
            {/* Indicador "NUEVO" */}
            <span className="text-[9px] font-bold bg-primary text-primary-foreground px-1.5 py-0.5 rounded animate-pulse">
              ÚLT
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/30 text-muted-foreground">
            <ShieldCheck className="size-4" />
            <span className="text-xs">Esperando detecciones...</span>
          </div>
        )}
      </div>

      {/* ── Lista de historial (últimas N) ── */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {loading ? (
          <div className="flex justify-center items-center h-full">
            <p className="text-xs text-muted-foreground animate-pulse">Cargando...</p>
          </div>
        ) : detecciones.length <= 1 ? null : (
          <div className="divide-y divide-border/50">
            {detecciones.slice(1).map((d) => (
              <div
                key={d.id}
                className="flex items-center gap-2.5 px-3 py-2 hover:bg-muted/30 transition-colors"
              >
                <VehiculoIcon tipo={d.tipo_vehiculo} className="size-3.5 text-muted-foreground" />
                <span className="font-mono font-bold text-sm text-foreground tracking-wider flex-1">
                  {d.placa}
                </span>
                <div className="text-right shrink-0">
                  {d.confianza != null && <ConfBadge v={d.confianza} />}
                  <p className="text-[10px] text-muted-foreground mt-0.5">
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
        <div className="px-3 py-1.5 border-t border-border bg-muted/10 shrink-0">
          <p className="text-[10px] text-muted-foreground text-center">
            Mostrando las últimas {detecciones.length} · {totalHoy} total hoy
          </p>
        </div>
      )}
    </div>
  )
}
