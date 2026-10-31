import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RefreshCw } from 'lucide-react'

function authHeaders() { return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }; }

const API_BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:5087/api').replace(/\/+$/, '')
const FONT     = 'var(--font-mono, monospace)'

// ── Types ─────────────────────────────────────────────────────────────────────

type Status = 'online' | 'idle' | 'offline'

interface CameraDetail {
  status: Status
  hlsUrl: string
  rtspUrl: string
  latencyMs: number
  hlsViewers: number
  streamReady: boolean
  readyReaders: number
  totalReaders: number
  bytesReceived: number
  bytesSent: number
  sourceType: string
  createdAt?: string
  segmentDuration: string
  hlsSegments: number
}

interface RfidDetail {
  status: Status
  ip: string
  port: number
  porticoId: string
  cooldownS: number
  latencyMs: number
  detail: string
  protocol: string
  frameFormat: string
}

interface JetsonDetail {
  status: Status
  metricsUrl: string
  detectorRunning: boolean
  uptimeS: number
  detail?: string
  cpu: { avgPct: number; coresPct: number[]; tempC: number }
  gpu: { loadPct: number; tempC: number }
  ram: { usedMb: number; totalMb: number; pct: number }
  disk: { usedGb: number; totalGb: number; pct: number }
}

interface DetailData {
  timestamp: string
  camera: CameraDetail
  rfid: RfidDetail
  jetson: JetsonDetail
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmt(d: Date) {
  return d.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
}

function fmtBytes(b: number): string {
  if (b <= 0) return '—'
  if (b < 1024) return `${b} B`
  if (b < 1024 ** 2) return `${(b / 1024).toFixed(1)} KB`
  if (b < 1024 ** 3) return `${(b / 1024 ** 2).toFixed(1)} MB`
  return `${(b / 1024 ** 3).toFixed(2)} GB`
}

function fmtUptime(s: number): string {
  if (!s) return '—'
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${sec}s`
  return `${sec}s`
}

function statusDot(s: Status) {
  const color = s === 'online' ? 'rgba(255,255,255,0.9)' : s === 'idle' ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.12)'
  return (
    <span style={{ position: 'relative', display: 'inline-flex', width: 6, height: 6, flexShrink: 0 }}>
      {s === 'online' && (
        <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', backgroundColor: color, opacity: 0.45, animation: 'ping 1.5s cubic-bezier(0,0,0.2,1) infinite' }} />
      )}
      <span style={{ position: 'relative', width: 6, height: 6, borderRadius: '50%', backgroundColor: color }} />
    </span>
  )
}

function statusText(s: Status) {
  if (s === 'online')  return 'en línea'
  if (s === 'idle')    return 'en espera'
  return 'sin conexión'
}

// ── Bar (porcentaje horizontal) ───────────────────────────────────────────────

function Bar({ pct, warn = 70, crit = 90 }: { pct: number; warn?: number; crit?: number }) {
  const color = pct >= crit ? 'rgba(255,255,255,0.7)' : pct >= warn ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.18)'
  return (
    <div style={{ height: 2, background: 'rgba(255,255,255,0.06)', borderRadius: 1, overflow: 'hidden', width: '100%' }}>
      <div style={{ height: '100%', width: `${Math.min(pct, 100)}%`, background: color, borderRadius: 1, transition: 'width 0.6s ease' }} />
    </div>
  )
}

// ── Metric row ────────────────────────────────────────────────────────────────

function Row({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, padding: '5px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
      <span style={{ fontSize: 9, letterSpacing: '0.28em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.28)', flexShrink: 0 }}>
        {label}
      </span>
      <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.72)', textAlign: 'right', fontFamily: FONT }}>
        {value}
        {sub && <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.3)', marginLeft: 6 }}>{sub}</span>}
      </span>
    </div>
  )
}

// ── Section header ────────────────────────────────────────────────────────────

function SectionHead({ index, title, status, tag }: { index: string; title: string; status: Status; tag?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
      <span style={{ fontSize: 9, letterSpacing: '0.3em', color: 'rgba(255,255,255,0.2)', width: 20 }}>{index}</span>
      {statusDot(status)}
      <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.08em', color: 'rgba(255,255,255,0.9)', flex: 1 }}>
        {title}
      </span>
      <span style={{ fontSize: 9, letterSpacing: '0.25em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.25)' }}>
        {tag ?? statusText(status)}
      </span>
    </div>
  )
}

// ── Camera section ────────────────────────────────────────────────────────────

function CameraSection({ cam }: { cam: CameraDetail }) {
  return (
    <div>
      <SectionHead index="01" title="Cámara IP" status={cam.status} />

      {/* Big latency */}
      <div style={{ marginBottom: 20 }}>
        <span style={{ fontSize: 36, fontWeight: 700, letterSpacing: '-0.02em', color: cam.latencyMs > 400 ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.9)' }}>
          {cam.latencyMs > 0 ? cam.latencyMs : '—'}
        </span>
        <span style={{ fontSize: 9, letterSpacing: '0.3em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.25)', marginLeft: 8 }}>ms HLS</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
        <Row label="Estado stream"   value={cam.streamReady ? 'activo' : 'inactivo'} />
        <Row label="Viewers HLS"     value={cam.hlsViewers} />
        <Row label="Lectores activos" value={cam.readyReaders} sub={`/ ${cam.totalReaders} total`} />
        <Row label="Bytes recibidos"  value={fmtBytes(cam.bytesReceived)} />
        <Row label="Bytes enviados"   value={fmtBytes(cam.bytesSent)} />
        <Row label="Fuente"           value={cam.sourceType} />
        <Row label="Segmento HLS"     value={cam.segmentDuration} sub={`${cam.hlsSegments} segs`} />
        <Row label="HLS URL"          value={<span style={{ fontSize: 9, wordBreak: 'break-all' }}>{cam.hlsUrl}</span>} />
        <Row label="RTSP URL"         value={<span style={{ fontSize: 9, wordBreak: 'break-all' }}>{cam.rtspUrl}</span>} />
        {cam.createdAt && <Row label="Stream desde" value={new Date(cam.createdAt).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} />}
      </div>
    </div>
  )
}

// ── RFID section ──────────────────────────────────────────────────────────────

function RfidSection({ rfid }: { rfid: RfidDetail }) {
  return (
    <div>
      <SectionHead index="02" title="Lector RFID" status={rfid.status} />

      <div style={{ marginBottom: 20 }}>
        <span style={{ fontSize: 36, fontWeight: 700, letterSpacing: '-0.02em', color: rfid.latencyMs > 400 ? 'rgba(255,255,255,0.55)' : rfid.latencyMs < 0 ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.9)' }}>
          {rfid.latencyMs > 0 ? rfid.latencyMs : '—'}
        </span>
        <span style={{ fontSize: 9, letterSpacing: '0.3em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.25)', marginLeft: 8 }}>ms TCP</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
        <Row label="Diagnóstico"   value={rfid.detail} />
        <Row label="Dirección IP"  value={rfid.ip} />
        <Row label="Puerto"        value={rfid.port} />
        <Row label="Pórtico"       value={rfid.porticoId} />
        <Row label="Protocolo"     value={rfid.protocol} />
        <Row label="Formato frame" value={rfid.frameFormat} />
        <Row label="Cooldown"      value={`${rfid.cooldownS} s`} />
      </div>
    </div>
  )
}

// ── Jetson section ────────────────────────────────────────────────────────────

function JetsonSection({ j }: { j: JetsonDetail }) {
  const offline = j.status === 'offline'

  return (
    <div style={{ opacity: offline ? 0.45 : 1, transition: 'opacity 0.4s' }}>
      <SectionHead index="03" title="Jetson Nano" status={j.status} tag={j.detectorRunning ? 'detector activo' : j.status === 'offline' ? 'sin conexión' : 'detector inactivo'} />

      {offline ? (
        <p style={{ fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.2)', marginBottom: 20 }}>
          {j.detail ?? 'Agente no responde'}
        </p>
      ) : (
        <>
          {/* CPU */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 9, letterSpacing: '0.28em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.28)' }}>CPU</span>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.72)', fontFamily: FONT }}>
                {j.cpu.avgPct}%
                {j.cpu.tempC >= 0 && <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.3)', marginLeft: 8 }}>{j.cpu.tempC}°C</span>}
              </span>
            </div>
            <Bar pct={j.cpu.avgPct} />
            {j.cpu.coresPct.length > 0 && (
              <div style={{ display: 'flex', gap: 3, marginTop: 6 }}>
                {j.cpu.coresPct.map((p, i) => (
                  <div key={i} style={{ flex: 1 }}>
                    <div style={{ height: 1, background: 'rgba(255,255,255,0.06)', borderRadius: 1 }}>
                      <div style={{ height: '100%', width: `${p}%`, background: 'rgba(255,255,255,0.22)', borderRadius: 1 }} />
                    </div>
                    <div style={{ fontSize: 7, color: 'rgba(255,255,255,0.2)', textAlign: 'center', marginTop: 2, fontFamily: FONT }}>{p}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* GPU */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 9, letterSpacing: '0.28em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.28)' }}>GPU</span>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.72)', fontFamily: FONT }}>
                {j.gpu.loadPct >= 0 ? `${j.gpu.loadPct}%` : '—'}
                {j.gpu.tempC >= 0 && <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.3)', marginLeft: 8 }}>{j.gpu.tempC}°C</span>}
              </span>
            </div>
            <Bar pct={j.gpu.loadPct >= 0 ? j.gpu.loadPct : 0} />
          </div>

          {/* RAM */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 9, letterSpacing: '0.28em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.28)' }}>RAM</span>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.72)', fontFamily: FONT }}>
                {j.ram.usedMb} <span style={{ color: 'rgba(255,255,255,0.3)' }}>/ {j.ram.totalMb} MB</span>
              </span>
            </div>
            <Bar pct={j.ram.pct} />
          </div>

          {/* Disk */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 9, letterSpacing: '0.28em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.28)' }}>Disco</span>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.72)', fontFamily: FONT }}>
                {j.disk.usedGb} <span style={{ color: 'rgba(255,255,255,0.3)' }}>/ {j.disk.totalGb} GB</span>
              </span>
            </div>
            <Bar pct={j.disk.pct} warn={60} crit={80} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            <Row label="Uptime"    value={fmtUptime(j.uptimeS)} />
            <Row label="Detector"  value={j.detectorRunning ? 'en ejecución' : 'detenido'} />
            <Row label="Endpoint"  value={<span style={{ fontSize: 9 }}>{j.metricsUrl}</span>} />
          </div>
        </>
      )}
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export function Hardware() {
  const [data,       setData]       = useState<DetailData | null>(null)
  const [loading,    setLoading]    = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [lastCheck,  setLastCheck]  = useState<Date | null>(null)

  const load = useCallback(async (spinner = false) => {
    if (spinner) setRefreshing(true)
    try {
      const res = await fetch(`${API_BASE}/hardware/detail`, { headers: authHeaders() })
      if (res.ok) {
        setData(await res.json())
        setLastCheck(new Date())
      }
    } catch { /* backend unreachable */ }
    setLoading(false)
    if (spinner) setRefreshing(false)
  }, [])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    const id = setInterval(() => load(), 8000)
    return () => clearInterval(id)
  }, [load])

  return (
    <div style={{ height: 'calc(100vh - 64px)', fontFamily: FONT, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

      {/* ── Top bar ─────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 28px', borderBottom: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 9, letterSpacing: '0.35em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.28)' }}>
            Operador · Hardware
          </span>
          {!loading && data && (
            <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.18)', letterSpacing: '0.15em' }}>
              {[data.camera.status, data.rfid.status, data.jetson.status].filter(s => s === 'online').length} / 3 en línea
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          {lastCheck && (
            <span style={{ fontSize: 9, letterSpacing: '0.22em', color: 'rgba(255,255,255,0.2)' }}>{fmt(lastCheck)}</span>
          )}
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 9, letterSpacing: '0.25em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.28)', background: 'none', border: 'none', cursor: 'pointer', opacity: refreshing ? 0.4 : 1 }}
          >
            <RefreshCw style={{ width: 11, height: 11, animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
            refrescar
          </button>
        </div>
      </div>

      {/* ── Body ────────────────────────────────────────────────────────── */}
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }} className="custom-scrollbar">
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
            <span style={{ fontSize: 9, letterSpacing: '0.35em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.2)', animation: 'pulse 2s cubic-bezier(0.4,0,0.6,1) infinite' }}>
              Verificando…
            </span>
          </div>
        ) : !data ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
            <span style={{ fontSize: 9, letterSpacing: '0.35em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.15)' }}>
              Backend no responde
            </span>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', height: '100%' }}
            >
              {/* Camera */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0 }}
                style={{ padding: '28px 32px', borderRight: '1px solid rgba(255,255,255,0.06)', overflowY: 'auto' }}
                className="custom-scrollbar"
              >
                <CameraSection cam={data.camera} />
              </motion.div>

              {/* RFID */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.06 }}
                style={{ padding: '28px 32px', borderRight: '1px solid rgba(255,255,255,0.06)', overflowY: 'auto' }}
                className="custom-scrollbar"
              >
                <RfidSection rfid={data.rfid} />
              </motion.div>

              {/* Jetson */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.12 }}
                style={{ padding: '28px 32px', overflowY: 'auto' }}
                className="custom-scrollbar"
              >
                <JetsonSection j={data.jetson} />
              </motion.div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  )
}
