import { useState, useEffect } from 'react'
import { LiveVideoPlayerHLS } from '@/components/LiveVideoPlayerHLS'
import { Button } from '@/components/ui/button'
import { VehiclePlateBadge } from '@/components/ui/vehicle-plate'
import { useTransitosEnVivo, type EstadoConexion } from '@/hooks/useTransitosEnVivo'
import type { Transito } from '@/lib/transitos'
import { cn } from '@/lib/utils'
import { Maximize2, Minimize2, Car, Truck, Bus, Bike, RotateCw, WifiOff } from 'lucide-react'

function authHeaders() { return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }; }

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

// ── Helpers ──────────────────────────────────────────────────────────────────

const ESTADO: Record<string, { label: string; className: string }> = {
  cobrado:    { label: 'Cobrado',    className: 'text-success' },
  pendiente:  { label: 'Pendiente',  className: 'text-warning' },
  infraccion: { label: 'Infracción', className: 'text-error' },
  exento:     { label: 'Exento',     className: 'text-muted-foreground' },
  revertido:  { label: 'Revertido',  className: 'text-muted-foreground' },
}

const ORIGEN: Record<string, string> = {
  camara:        'Cámara',
  rfid:          'TAG',
  'camara+rfid': 'Cámara + TAG',
}

const CONEXION: Record<EstadoConexion, { label: string; className: string; dot: string }> = {
  conectado:    { label: 'En vivo',       className: 'text-success', dot: 'bg-success' },
  conectando:   { label: 'Conectando…',   className: 'text-warning', dot: 'bg-warning' },
  reconectando: { label: 'Reconectando…', className: 'text-warning', dot: 'bg-warning' },
  desconectado: { label: 'Sin conexión',  className: 'text-error',   dot: 'bg-error' },
}

const COP = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })

function signalStrength(status: HwStatus, latencyMs: number): number {
  if (status === 'offline') return 0
  if (status === 'idle')    return 1
  if (latencyMs < 50)  return 4
  if (latencyMs < 150) return 3
  if (latencyMs < 400) return 2
  return 1
}

function hwColor(status: HwStatus): string {
  if (status === 'online') return 'var(--success)'
  if (status === 'idle')   return 'var(--warning)'
  return 'var(--muted-foreground)'
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('es-CO', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  })
}

function fmtVence(iso: string) {
  return new Date(iso).toLocaleString('es-CO', {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
  })
}

// Ícono según la categoría tarifaria (MOTO, I–V, IE_*).
function vehicleIcon(categoria: string | null | undefined) {
  const c = categoria?.toUpperCase() ?? ''
  if (['III', 'IV', 'V', 'IE_CARGA_PESADA', 'IE_EXTRA_DIM'].includes(c)) return <Truck className="size-3.5 shrink-0" />
  if (c === 'II' || c === 'IE_ESCOLAR') return <Bus  className="size-3.5 shrink-0" />
  if (c === 'MOTO')                     return <Bike className="size-3.5 shrink-0" />
  return <Car className="size-3.5 shrink-0" />
}

// ── Signal Bars ───────────────────────────────────────────────────────────────

function SignalBars({ strength, color }: { strength: number; color: string }) {
  const heights = [5, 8, 11, 14]
  return (
    <div className="flex items-end gap-px" aria-hidden>
      {heights.map((h, i) => (
        <div
          key={i}
          className="w-[3px] rounded-[1px] transition-colors duration-150"
          style={{ height: `${h}px`, backgroundColor: i < strength ? color : 'var(--border)' }}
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
        const res = await fetch(`${API_BASE}/hardware/status`, { headers: authHeaders() })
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

// ── Feed ──────────────────────────────────────────────────────────────────────

function EventoTransito({ t, reciente }: { t: Transito; reciente: boolean }) {
  const estado = ESTADO[t.estado] ?? { label: t.estado, className: 'text-muted-foreground' }
  const origen = ORIGEN[t.origenDeteccion] ?? t.origenDeteccion
  const vence  = t.estado === 'pendiente' && t.venceEn

  return (
    <li className={cn('px-4 py-3 border-b border-border flex flex-col gap-1.5', reciente && 'bg-muted/40')}>
      <div className="flex items-center justify-between gap-2">
        <VehiclePlateBadge plate={t.placa} size="sm" />
        <span className={cn('text-xs font-semibold uppercase tracking-wider', estado.className)}>
          {estado.label}
        </span>
      </div>

      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {vehicleIcon(t.categoria)}
        <span>
          {t.categoria ? `Cat. ${t.categoria}${t.categoriaEstimada ? ' (est.)' : ''}` : 'Sin categoría'}
        </span>
        <span aria-hidden>·</span>
        <span>{origen}</span>
        <span className="ml-auto font-mono tabular-nums">{fmtTime(t.timestamp)}</span>
      </div>

      {(t.monto > 0 || vence) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          {t.monto > 0 ? (
            <span className="font-mono tabular-nums text-foreground">
              {COP.format(t.monto)}
              {t.estado === 'cobrado' && t.pagadoCon && (
                <span className="font-sans text-muted-foreground"> · con {t.pagadoCon}</span>
              )}
            </span>
          ) : <span />}
          {vence && (
            <span className="text-warning">
              Vence <span className="font-mono tabular-nums">{fmtVence(vence)}</span>
            </span>
          )}
        </div>
      )}
    </li>
  )
}

function FeedVacio({ conexion, onReintentar }: { conexion: EstadoConexion; onReintentar: () => void }) {
  if (conexion === 'desconectado') {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
        <WifiOff className="size-5 text-error" aria-hidden />
        <p className="text-sm text-foreground">Sin conexión al feed en vivo</p>
        <p className="text-xs text-muted-foreground">Los pasos por el pórtico no aparecerán hasta reconectar.</p>
        <Button size="sm" variant="outline" className="rounded-sm" onClick={onReintentar}>
          <RotateCw className="size-3.5" /> Reintentar
        </Button>
      </div>
    )
  }
  return (
    <p className="px-6 py-10 text-center text-xs text-muted-foreground">
      {conexion === 'conectado'
        ? 'Aún no hay tránsitos. Cada paso por el pórtico aparece aquí al instante.'
        : 'Conectando al feed en vivo…'}
    </p>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────

export function MonitoreoVivo() {
  const [fullscreen, setFullscreen] = useState(false)
  const hardware = useHardwareStatus()
  const { transitos: detecciones, totalHoy, conexion, error, reintentar } = useTransitosEnVivo(40)
  const estadoConexion = CONEXION[conexion]

  // Live clock
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const timeStr = now.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
  const dateStr = now.toLocaleDateString('es-CO', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })

  const wrapperCls = fullscreen
    ? 'fixed inset-0 z-50 bg-background flex flex-col'
    : 'h-[calc(100vh-64px)] flex flex-col overflow-hidden'

  return (
    <div className={wrapperCls}>

      {/* ── Status bar ─────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-2.5 border-b border-border shrink-0 bg-background">

        {/* Left: portico + connection */}
        <div className="flex items-center gap-5">
          <span className="font-mono text-xs font-bold tracking-[0.18em] text-foreground uppercase select-none">
            {PORTICO_LABEL}
          </span>
          <div className="flex items-center gap-2" role="status" aria-live="polite">
            <span className={cn('size-2 rounded-full', estadoConexion.dot)} aria-hidden />
            <span className={cn('text-xs font-semibold uppercase tracking-wider', estadoConexion.className)}>
              {estadoConexion.label}
            </span>
          </div>
        </div>

        {/* Center: hardware indicators */}
        <div className="flex items-center gap-6">
          {hardware.map(c => {
            const color = hwColor(c.status)
            return (
              <div
                key={c.id}
                className="flex items-center gap-2"
                title={`${c.label} — ${c.detail}${c.latencyMs > 0 ? ` (${c.latencyMs} ms)` : ''}`}
              >
                <span className="text-[11px] text-muted-foreground tracking-wider uppercase">{c.id}</span>
                <SignalBars strength={signalStrength(c.status, c.latencyMs)} color={color} />
                {c.latencyMs > 0 && (
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground">{c.latencyMs} ms</span>
                )}
              </div>
            )
          })}
        </div>

        {/* Right: clock + fullscreen */}
        <div className="flex items-center gap-4">
          <span className="font-mono text-xs text-muted-foreground tabular-nums select-none">
            {dateStr} · {timeStr}
          </span>
          <button
            onClick={() => setFullscreen(f => !f)}
            className="text-muted-foreground hover:text-foreground transition-colors duration-150"
            title={fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            aria-label={fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
          >
            {fullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </button>
        </div>
      </div>

      {/* ── Error banner ───────────────────────────────────────────────── */}
      {error && (
        <div role="alert" className="flex items-center justify-between gap-4 px-5 py-2 border-b border-border bg-error/10 shrink-0">
          <span className="text-sm text-error">{error}</span>
          <Button size="sm" variant="outline" className="rounded-sm" onClick={reintentar}>
            <RotateCw className="size-3.5" /> Reintentar
          </Button>
        </div>
      )}

      {/* ── Main area ──────────────────────────────────────────────────── */}
      <div className="flex flex-1 min-h-0">

        {/* Video */}
        <div className="flex-1 min-w-0 relative bg-black">
          <LiveVideoPlayerHLS streamId={STREAM_ID} className="w-full h-full" />

          <div className="absolute bottom-4 left-4 pointer-events-none">
            <span className="font-mono text-xs tracking-wider text-white/70 select-none">
              {totalHoy} tránsitos hoy
            </span>
          </div>
        </div>

        {/* ── Transit feed ───────────────────────────────────────────── */}
        <aside className="w-80 shrink-0 flex flex-col border-l border-border bg-card" aria-label="Tránsitos en vivo">
          <div className="px-4 py-2.5 shrink-0 border-b border-border flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider uppercase text-muted-foreground select-none">
              Tránsitos
            </span>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">{totalHoy} hoy</span>
          </div>

          <div className="flex-1 overflow-y-auto min-h-0 custom-scrollbar">
            {detecciones.length > 0 ? (
              <ul>
                {detecciones.map((d, i) => <EventoTransito key={d.id} t={d} reciente={i === 0} />)}
              </ul>
            ) : (
              <FeedVacio conexion={conexion} onReintentar={reintentar} />
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
