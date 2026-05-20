import { useState, useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { LiveVideoPlayerHLS } from '@/components/LiveVideoPlayerHLS'
import { supabase } from '@/lib/supabase'
import { Maximize2, Minimize2, Car, Truck, Bus, Bike } from 'lucide-react'

const PORTICO_LABEL = 'PÓRTICO NORTE·1'
const STREAM_ID     = 'camara1'
const API_BASE      = (import.meta.env.VITE_API_URL ?? 'http://localhost:5087/api').replace(/\/+$/, '')

// ── Types ────────────────────────────────────────────────────────────────────

type HwStatus = 'online' | 'idle' | 'offline'

interface ComponentStatus {
  id: string
  label: string
  status: HwStatus
  endpoint: string
  latencyMs: number
  detail: string
}

interface Deteccion {
  id: string
  portico_id: string
  placa: string
  monto: number
  timestamp: string
  estado: string
  tipo_vehiculo?: string | null
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function signalStrength(status: HwStatus, latencyMs: number): number {
  if (status === 'offline') return 0
  if (status === 'idle')    return 1
  if (latencyMs < 50)  return 4
  if (latencyMs < 150) return 3
  if (latencyMs < 400) return 2
  return 1
}

function estadoColor(estado: string): string {
  if (estado === 'cobrado')    return 'var(--color-success, #22c55e)'
  if (estado === 'infraccion') return 'var(--color-error,   #ef4444)'
  return '#f59e0b'
}

function hwColor(status: HwStatus): string {
  if (status === 'online')  return 'hsl(var(--primary))'
  if (status === 'idle')    return '#f59e0b'
  return '#374151'
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('es-CO', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  })
}

function vehicleIcon(tipo: string | null | undefined) {
  const t = tipo?.toLowerCase() ?? ''
  if (t.includes('camion') || t.includes('truck')) return <Truck className="size-3 shrink-0 opacity-50" />
  if (t.includes('bus'))                            return <Bus   className="size-3 shrink-0 opacity-50" />
  if (t.includes('moto') || t.includes('bike'))    return <Bike  className="size-3 shrink-0 opacity-50" />
  return <Car className="size-3 shrink-0 opacity-50" />
}

// ── Signal Bars ───────────────────────────────────────────────────────────────

function SignalBars({ strength, color }: { strength: number; color: string }) {
  const heights = [5, 8, 11, 14]
  return (
    <div className="flex items-end gap-px">
      {heights.map((h, i) => (
        <div
          key={i}
          style={{
            height: `${h}px`,
            width: '3px',
            backgroundColor: i < strength ? color : '#2a2a2a',
            borderRadius: '1px',
            transition: 'background-color 0.4s',
          }}
        />
      ))}
    </div>
  )
}

// ── Hardware Hook ─────────────────────────────────────────────────────────────

function useHardwareStatus() {
  const [components, setComponents] = useState<ComponentStatus[]>([])

  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch(`${API_BASE}/hardware/status`)
        if (!res.ok) return
        const data = await res.json()
        setComponents(data.components ?? [])
      } catch { /* backend might not be reachable yet */ }
    }
    check()
    const id = setInterval(check, 6000)
    return () => clearInterval(id)
  }, [])

  return components
}

// ── Main Component ────────────────────────────────────────────────────────────

export function MonitoreoVivo() {
  const [fullscreen, setFullscreen]     = useState(false)
  const [detecciones, setDetecciones]   = useState<Deteccion[]>([])
  const [totalHoy, setTotalHoy]         = useState(0)
  const lastTsRef                       = useRef<string>('')
  const hardware                        = useHardwareStatus()

  // Live clock
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  // Initial load
  useEffect(() => {
    const load = async () => {
      const { data, count } = await supabase
        .from('transitos')
        .select('*', { count: 'exact' })
        .order('timestamp', { ascending: false })
        .limit(30)
      setDetecciones(data ?? [])
      setTotalHoy(count ?? 0)
      if (data?.length) lastTsRef.current = data[0].timestamp
    }
    load()
  }, [])

  // Polling + Realtime
  useEffect(() => {
    const poll = async () => {
      if (!lastTsRef.current) return
      const { data, count } = await supabase
        .from('transitos')
        .select('*', { count: 'exact' })
        .gt('timestamp', lastTsRef.current)
        .order('timestamp', { ascending: false })
      if (data?.length) {
        lastTsRef.current = data[0].timestamp
        setTotalHoy(count ?? 0)
        setDetecciones(prev => {
          const seen = new Set(prev.map(d => d.id))
          const new_ = data.filter(d => !seen.has(d.id))
          return new_.length ? [...new_, ...prev].slice(0, 40) : prev
        })
      }
    }

    const interval = setInterval(poll, 3000)
    const channel  = supabase
      .channel('rt:monitoreo-vivo')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'transitos' }, payload => {
        const d = payload.new as Deteccion
        if (d.timestamp <= lastTsRef.current) return
        lastTsRef.current = d.timestamp
        setTotalHoy(n => n + 1)
        setDetecciones(prev => prev.some(x => x.id === d.id) ? prev : [d, ...prev].slice(0, 40))
      })
      .subscribe()

    return () => { clearInterval(interval); supabase.removeChannel(channel) }
  }, [])

  const timeStr = now.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
  const dateStr = now.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' })
  const dayStr  = now.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase()

  const wrapperCls = fullscreen
    ? 'fixed inset-0 z-50 bg-background flex flex-col'
    : 'h-[calc(100vh-64px)] flex flex-col overflow-hidden'

  return (
    <div className={wrapperCls} style={{ fontFamily: 'var(--font-mono, monospace)' }}>

      {/* ── Status bar ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 py-2.5 border-b border-border/30 shrink-0 bg-background/80 backdrop-blur-sm">

        {/* Left: portico + live dot */}
        <div className="flex items-center gap-5">
          <span className="text-[11px] font-bold tracking-[0.18em] text-foreground uppercase select-none">
            {PORTICO_LABEL}
          </span>
          <div className="flex items-center gap-1.5">
            <span className="relative flex size-1.5">
              <span className="absolute inset-0 rounded-full bg-primary opacity-70 animate-ping" />
              <span className="relative size-1.5 rounded-full bg-primary" />
            </span>
            <span className="text-[9px] text-primary tracking-[0.3em] uppercase">Transmitiendo</span>
          </div>
        </div>

        {/* Center: hardware indicators */}
        <div className="flex items-center gap-6">
          {hardware.map(c => {
            const str   = signalStrength(c.status, c.latencyMs)
            const color = hwColor(c.status)
            return (
              <div
                key={c.id}
                className="flex items-center gap-2"
                title={`${c.label} — ${c.detail}${c.latencyMs > 0 ? ` (${c.latencyMs}ms)` : ''}`}
              >
                <span className="text-[9px] text-muted-foreground/60 tracking-[0.2em] uppercase">
                  {c.id}
                </span>
                <SignalBars strength={str} color={color} />
                {c.latencyMs > 0 && (
                  <span className="text-[9px]" style={{ color: color + 'aa' }}>
                    {c.latencyMs}ms
                  </span>
                )}
              </div>
            )
          })}
        </div>

        {/* Right: clock + fullscreen */}
        <div className="flex items-center gap-4">
          <span className="text-[10px] text-muted-foreground/70 tracking-widest select-none">
            {dateStr} · {timeStr} {dayStr}
          </span>
          <button
            onClick={() => setFullscreen(f => !f)}
            className="text-muted-foreground/50 hover:text-foreground transition-colors"
            title={fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
          >
            {fullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
          </button>
        </div>
      </div>

      {/* ── Main area ──────────────────────────────────────────────────── */}
      <div className="flex flex-1 min-h-0">

        {/* Video */}
        <div className="flex-1 min-w-0 relative bg-black">
          <LiveVideoPlayerHLS streamId={STREAM_ID} className="w-full h-full" />

          {/* Bottom-left overlay: detection count */}
          <div className="absolute bottom-4 left-4 pointer-events-none">
            <span
              className="text-[9px] tracking-[0.3em] uppercase select-none"
              style={{ color: 'rgba(255,255,255,0.3)', fontFamily: 'var(--font-mono)' }}
            >
              {totalHoy} detecciones hoy
            </span>
          </div>
        </div>

        {/* ── Detection feed ─────────────────────────────────────────── */}
        <div
          className="w-[268px] shrink-0 flex flex-col border-l"
          style={{ borderColor: 'rgba(255,255,255,0.06)' }}
        >
          {/* Feed header */}
          <div
            className="px-4 py-2.5 shrink-0 border-b flex items-center justify-between"
            style={{ borderColor: 'rgba(255,255,255,0.06)' }}
          >
            <span className="text-[9px] tracking-[0.3em] uppercase text-muted-foreground/50 select-none">
              / Eventos
            </span>
            <span className="text-[9px] text-muted-foreground/40 tabular-nums">
              {totalHoy}
            </span>
          </div>

          {/* Feed lines */}
          <div className="flex-1 overflow-y-auto min-h-0 custom-scrollbar">
            <AnimatePresence initial={false}>
              {detecciones.map((d, i) => (
                <motion.div
                  key={d.id}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="px-4 py-2.5 border-b flex flex-col gap-0.5"
                  style={{
                    borderColor: 'rgba(255,255,255,0.04)',
                    background: i === 0 ? 'rgba(234,88,12,0.05)' : 'transparent',
                  }}
                >
                  {/* Row 1: placa */}
                  <div className="flex items-center justify-between">
                    <span
                      className="text-[13px] font-bold tracking-[0.1em]"
                      style={{ color: i === 0 ? 'hsl(var(--primary))' : 'var(--foreground)' }}
                    >
                      {d.placa}
                    </span>
                    <span
                      className="text-[9px] font-semibold tracking-[0.15em] uppercase"
                      style={{ color: estadoColor(d.estado) }}
                    >
                      {d.estado}
                    </span>
                  </div>

                  {/* Row 2: vehicle type + timestamp */}
                  <div className="flex items-center gap-1.5">
                    {vehicleIcon(d.tipo_vehiculo)}
                    {d.tipo_vehiculo && (
                      <span className="text-[9px] text-muted-foreground/50 uppercase tracking-widest">
                        {d.tipo_vehiculo}
                      </span>
                    )}
                    <span className="ml-auto text-[9px] text-muted-foreground/40 tabular-nums">
                      {fmtTime(d.timestamp)}
                    </span>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {detecciones.length === 0 && (
              <div className="flex items-center justify-center h-24">
                <span className="text-[9px] tracking-[0.3em] uppercase text-muted-foreground/30 animate-pulse">
                  Esperando señal…
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
