import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { ImageOff, X, Search, AlertTriangle } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5087/api';
function authHeaders() { return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }; }

interface Infraccion {
  id: string;
  transitoId: string;
  placa: string;
  imagenUrl?: string;
  estado: string;
  creadoEn: string;
}

type EstadoKey = 'pendiente' | 'pagada' | 'apelada';

const ESTADOS: EstadoKey[] = ['pendiente', 'pagada', 'apelada'];

const ESTADO_CONFIG: Record<EstadoKey, {
  label: string;
  textClass: string;
  desc: string;
}> = {
  pendiente: {
    label: 'Pendiente',
    textClass: 'text-warning font-bold tracking-widest',
    desc: 'Pendiente de revisión · Requiere atención',
  },
  pagada: {
    label: 'Pagada',
    textClass: 'text-primary font-bold tracking-widest',
    desc: 'Pago confirmado · Infracción saldada',
  },
  apelada: {
    label: 'Apelada',
    textClass: 'text-primary font-bold tracking-widest',
    desc: 'Recurso interpuesto · En revisión legal',
  },
};

// Textos de confirmación al cambiar estado
const CONFIRM_MSG: Record<EstadoKey, { title: string; body: string }> = {
  pagada:    { title: '¿Marcar como Pagada?',   body: 'Esta acción registrará el pago de la infracción y cerrará el expediente.' },
  pendiente: { title: '¿Revertir a Pendiente?', body: 'La infracción volverá a estado de revisión activa. Confirme si esto es correcto.' },
  apelada:   { title: '¿Marcar como Apelada?',  body: 'Se registrará un recurso de apelación sobre esta infracción.' },
};

function fmtFecha(iso: string) {
  return new Date(iso).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
function fmtFull(iso: string) {
  return new Date(iso).toLocaleString('es-CO', {
    day: '2-digit', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  });
}

// ─── Confirm Dialog ────────────────────────────────────────────────────────────
function ConfirmDialog({
  targetEstado,
  onConfirm,
  onCancel,
}: {
  targetEstado: EstadoKey;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const msg = CONFIRM_MSG[targetEstado];
  const accentClass =
    targetEstado === 'pagada'    ? 'border-primary text-primary' :
    targetEstado === 'apelada'   ? 'border-primary text-primary' :
                                   'border-warning text-warning';
  const btnClass =
    targetEstado === 'pagada'    ? 'bg-primary hover:opacity-90' :
    targetEstado === 'apelada'   ? 'bg-primary hover:opacity-90' :
                                   'bg-warning hover:opacity-90';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.12 }}
      className="fixed inset-0 z-[60] flex items-center justify-center p-6"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
      onClick={onCancel}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={e => e.stopPropagation()}
        className={`w-full max-w-sm bg-card border-l-2 border border-border overflow-hidden ${accentClass}`}
        style={{ borderRadius: 'var(--radius)' }}
      >
        {/* Header */}
        <div className="flex items-start gap-3 px-5 py-4 border-b border-border">
          <AlertTriangle size={14} className={`mt-0.5 flex-shrink-0 ${accentClass.split(' ')[1]}`} />
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.06em] text-foreground">
              {msg.title}
            </p>
            <p className="font-mono text-[10px] text-muted-foreground mt-1 leading-relaxed">
              {msg.body}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-1.5 px-5 py-3">
          <button
            onClick={onConfirm}
            className={`flex-1 py-2 font-mono text-[9px] font-bold tracking-[0.15em] uppercase text-white transition-opacity ${btnClass}`}
            style={{ borderRadius: 'var(--radius)' }}
          >
            Confirmar
          </button>
          <button
            onClick={onCancel}
            className="flex-1 py-2 font-mono text-[9px] font-semibold tracking-[0.15em] uppercase
              bg-secondary text-muted-foreground border border-border hover:text-foreground transition-colors"
            style={{ borderRadius: 'var(--radius)' }}
          >
            Cancelar
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Detail Modal ─────────────────────────────────────────────────────────────
function DetailModal({
  inf,
  onClose,
  onUpdate,
}: {
  inf: Infraccion;
  onClose: () => void;
  onUpdate: (id: string, estado: string) => Promise<boolean>;
}) {
  const [updating, setUpdating]             = useState(false);
  const [pendingEstado, setPendingEstado]   = useState<EstadoKey | null>(null);
  const cfg = ESTADO_CONFIG[inf.estado as EstadoKey] ?? ESTADO_CONFIG.pendiente;

  // Lock background scroll while modal is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  const requestCambio = (nuevoEstado: EstadoKey) => {
    if (nuevoEstado === inf.estado || updating) return;
    setPendingEstado(nuevoEstado);
  };

  const confirmCambio = async () => {
    if (!pendingEstado) return;
    setUpdating(true);
    setPendingEstado(null);
    await onUpdate(inf.id, pendingEstado);
    setUpdating(false);
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center p-6"
        style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)' }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.05, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 10 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          onClick={e => e.stopPropagation()}
          className="w-full max-w-2xl bg-card border border-border overflow-hidden"
          style={{ borderRadius: 'var(--radius)' }}
        >
          {/* Modal header */}
          <div className="flex items-start justify-between px-6 py-4 border-b border-border">
            <div>
              <p className={`font-mono text-[9px] tracking-[0.18em] uppercase mb-1 ${cfg.textClass}`}>
                {cfg.label}
              </p>
              <h2 className="font-mono text-4xl font-bold tracking-tight text-foreground leading-none">
                {inf.placa}
              </h2>
              <p className="font-mono text-[10px] text-muted-foreground mt-1 tracking-wide">
                {fmtFull(inf.creadoEn)}
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar"
              className="text-muted-foreground hover:text-foreground transition-colors p-1 border border-border"
              style={{ borderRadius: 'var(--radius)' }}
            >
              <X size={13} />
            </button>
          </div>

          {/* Modal body: left + right */}
          <div className="grid grid-cols-[1fr_200px]">
            {/* Left */}
            <div className="p-5 border-r border-border">
              <p className="font-mono text-[9px] font-semibold tracking-[0.12em] uppercase text-muted-foreground mb-2">
                Vehículo
              </p>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <p className="font-mono text-[8px] font-semibold tracking-[0.1em] uppercase text-muted-foreground mb-0.5">Placa</p>
                  <p className="font-mono text-sm text-foreground font-medium">{inf.placa}</p>
                </div>
                <div>
                  <p className="font-mono text-[8px] font-semibold tracking-[0.1em] uppercase text-muted-foreground mb-0.5">ID Tránsito</p>
                  <p className="font-mono text-[10px] text-muted-foreground break-all">{inf.transitoId.slice(0, 18)}…</p>
                </div>
              </div>

              <div className="h-px bg-border mb-4" />

              <p className="font-mono text-[9px] font-semibold tracking-[0.12em] uppercase text-muted-foreground mb-2">
                Evidencia fotográfica
              </p>
              {inf.imagenUrl ? (
                <a href={inf.imagenUrl} target="_blank" rel="noreferrer" className="block">
                  <img
                    src={inf.imagenUrl}
                    alt={`Foto ${inf.placa}`}
                    className="w-full max-h-40 object-cover brightness-90 grayscale-[30%] hover:brightness-100 hover:grayscale-0 transition-all"
                  />
                </a>
              ) : (
                <div className="flex items-center gap-2">
                  <ImageOff size={14} strokeWidth={1.2} className="text-muted-foreground/30" />
                  <span className="font-mono text-[9px] tracking-[0.2em] uppercase text-muted-foreground/40">
                    Sin imagen registrada
                  </span>
                </div>
              )}
            </div>

            {/* Right */}
            <div className="p-4">
              <p className="font-mono text-[8px] font-semibold tracking-[0.12em] uppercase text-muted-foreground mb-2">
                Cambiar estado
              </p>
              <div className="flex flex-col gap-0.5">
                {ESTADOS.map(e => {
                  const active = inf.estado === e;
                  const c = ESTADO_CONFIG[e];
                  const activeBg =
                    e === 'pagada'  ? 'bg-primary' :
                    e === 'apelada' ? 'bg-primary'  : 'bg-warning';
                  return (
                    <button
                      key={e}
                      onClick={() => requestCambio(e)}
                      disabled={updating}
                      className={`w-full py-2 font-mono text-[9px] font-semibold tracking-[0.15em] uppercase transition-all
                        ${active
                          ? `${activeBg} text-white`
                          : 'bg-secondary text-muted-foreground hover:text-foreground border border-border'
                        }`}
                      style={{ borderRadius: 'var(--radius)' }}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-5 py-2.5 border-t border-border">
            <span className="font-mono text-[9px] text-muted-foreground/40 tracking-[0.05em]">
              #{inf.id.slice(0, 8).toUpperCase()}
            </span>
            <span className="font-mono text-[9px] text-muted-foreground/50 tracking-[0.05em]">
              REGISTRADA {fmtFecha(inf.creadoEn)}
            </span>
          </div>
        </motion.div>
      </motion.div>

      {/* Confirm Dialog — rendered above modal */}
      <AnimatePresence>
        {pendingEstado && (
          <ConfirmDialog
            targetEstado={pendingEstado}
            onConfirm={confirmCambio}
            onCancel={() => setPendingEstado(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Log Row ──────────────────────────────────────────────────────────────────
function LogRow({ inf, onClick }: { inf: Infraccion; onClick: () => void }) {
  const cfg = ESTADO_CONFIG[inf.estado as EstadoKey] ?? ESTADO_CONFIG.pendiente;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}
      className="grid items-center gap-2.5 px-4 py-2.5 border-b border-border
        hover:bg-secondary cursor-pointer transition-colors group
        font-mono text-[11px]"
      style={{ gridTemplateColumns: '14px 1fr' }}
    >
      {/* Prompt */}
      <span className="text-border group-hover:text-primary transition-colors text-sm leading-none select-none">›</span>

      {/* Data line: placa · descripción · código · fecha · estado */}
      <div className="grid items-center gap-2 min-w-0"
        style={{ gridTemplateColumns: '80px 1fr 100px 90px 84px' }}>

        {/* PLACA — identificador principal, naranja primario */}
        <span className="text-primary font-bold tracking-[0.06em] whitespace-nowrap">
          {inf.placa}
        </span>

        {/* Descripción según estado */}
        <span className="text-muted-foreground/60 whitespace-nowrap overflow-hidden text-ellipsis text-[10px]">
          {cfg.desc}
        </span>

        {/* ID corto — código UUID legible */}
        <span className="text-foreground/35 font-mono text-[10px] tracking-wider whitespace-nowrap overflow-hidden text-ellipsis">
          #{inf.id.slice(0, 8).toUpperCase()}
        </span>

        <span className="text-muted-foreground whitespace-nowrap">{fmtFecha(inf.creadoEn)}</span>
        <span className={`text-[10px] font-bold tracking-[0.06em] whitespace-nowrap text-right uppercase ${cfg.textClass}`}>
          {cfg.label}
        </span>
      </div>
    </div>
  );
}

// ─── Sidebar Tab ──────────────────────────────────────────────────────────────
function SidebarTab({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-3.5 py-2.5 border-none transition-colors
        ${active ? 'bg-secondary' : 'bg-transparent hover:bg-secondary/60'}`}
    >
      <div className={`font-mono text-[10px] font-semibold tracking-[0.07em] uppercase transition-colors
        ${active ? 'text-foreground' : 'text-muted-foreground'}`}>
        {label}
      </div>
      <div className={`font-mono text-[22px] font-semibold tracking-tight tabular-nums leading-tight mt-0.5 transition-colors
        ${active ? 'text-primary' : 'text-foreground'}`}>
        {count}
      </div>
    </button>
  );
}

// ─── Main ────────────────────────────────────────────────────────────────────
export function Infracciones() {
  const [infracciones, setInfracciones] = useState<Infraccion[]>([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);
  const [filtro, setFiltro]             = useState<string>('all');
  const [query, setQuery]               = useState('');
  const [modal, setModal]               = useState<Infraccion | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const res = await axios.get(`${API_URL}/infracciones`, { headers: authHeaders() });
      setInfracciones(res.data);
      if (modal) {
        const updated = res.data.find((i: Infraccion) => i.id === modal.id);
        if (updated) setModal(updated);
      }
    } catch {
      setError('Error cargando infracciones');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  /** El backend valida la transición (RN-28) y responde 409 si no está permitida. */
  const handleUpdate = async (id: string, nuevoEstado: string): Promise<boolean> => {
    try {
      await axios.patch(`${API_URL}/infracciones/${id}/estado`, { estado: nuevoEstado }, { headers: authHeaders() });
      load();
      return true;
    } catch (e: unknown) {
      const mensaje = axios.isAxiosError(e) ? e.response?.data?.message : undefined;
      toast.error(mensaje ?? 'No se pudo cambiar el estado de la infracción.');
      return false;
    }
  };

  // Stats
  const total      = infracciones.length;
  const pagadas    = infracciones.filter(i => i.estado === 'pagada').length;
  const pendientes = infracciones.filter(i => i.estado === 'pendiente').length;
  const apeladas   = infracciones.filter(i => i.estado === 'apelada').length;

  // Filter + search
  const displayed = infracciones.filter(i => {
    const matchFiltro = filtro === 'all' || i.estado === filtro;
    const q = query.toLowerCase();
    const matchSearch = !q ||
      i.placa.toLowerCase().includes(q) ||
      i.id.toLowerCase().includes(q);
    return matchFiltro && matchSearch;
  });

  return (
    <div className="flex flex-col bg-background" style={{ height: 'calc(100vh - 64px)', fontFamily: 'var(--font-mono)' }}>

      {/* ── Centered wrapper ── */}
      <div className="flex flex-col h-full w-full max-w-4xl mx-auto px-6 pt-8 pb-6">

        {/* ── Header ── */}
        <div className="flex items-start justify-between pb-4 flex-shrink-0">
          <div>
            <h1 className="text-[21px] font-bold tracking-[-0.025em] text-foreground leading-tight">
              Infracciones
            </h1>
            <p className="font-mono text-[10.5px] tracking-[0.1em] text-muted-foreground uppercase mt-1">
              Módulo de control · Rol supervisor
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label
              className="flex items-center gap-2 bg-card border border-border px-3 py-1.5 min-w-[210px]
                focus-within:border-primary transition-colors cursor-text"
              style={{ borderRadius: 'var(--radius)' }}
            >
              <Search size={12} className="text-muted-foreground flex-shrink-0" />
              <input
                ref={searchRef}
                type="text"
                placeholder="Placa, codigo..."
                value={query}
                onChange={e => setQuery(e.target.value)}
                className="bg-transparent border-none outline-none font-mono text-[12px] text-foreground
                  placeholder:text-muted-foreground w-full"
              />
            </label>
          </div>
        </div>

        {/* ── Log Layout ── */}
        <div className="flex-1 overflow-hidden flex border border-border bg-card" style={{ borderRadius: 'var(--radius)' }}>

          {/* Sidebar */}
          <div className="w-[130px] flex-shrink-0 border-r border-border flex flex-col py-2">
            <SidebarTab label="Total"      count={total}      active={filtro === 'all'}        onClick={() => setFiltro('all')} />
            <SidebarTab label="Pagadas"    count={pagadas}    active={filtro === 'pagada'}     onClick={() => setFiltro('pagada')} />
            <SidebarTab label="Pendientes" count={pendientes} active={filtro === 'pendiente'}  onClick={() => setFiltro('pendiente')} />
            <SidebarTab label="Apeladas"   count={apeladas}   active={filtro === 'apelada'}    onClick={() => setFiltro('apelada')} />
          </div>

          {/* Log Container */}
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {loading ? (
                <div className="flex items-center justify-center h-40">
                  <span className="font-mono text-[10px] text-muted-foreground/30 tracking-[0.3em] uppercase">Cargando…</span>
                </div>
              ) : error ? (
                <div className="text-center py-16">
                  <p className="font-mono text-[11px] text-destructive tracking-[0.15em]">{error}</p>
                </div>
              ) : displayed.length === 0 ? (
                <div className="text-center py-14">
                  <p className="font-mono text-[11px] text-muted-foreground/40 tracking-[0.06em] uppercase">
                    Sin registros para este filtro.
                  </p>
                </div>
              ) : (
                displayed.map(inf => (
                  <LogRow
                    key={inf.id}
                    inf={inf}
                    onClick={() => setModal(inf)}
                  />
                ))
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-border px-4 py-2">
              <span className="font-mono text-[10px] text-muted-foreground tracking-[0.05em]">
                {displayed.length} registro{displayed.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Detail Modal ── */}
      <AnimatePresence>
        {modal && (
          <DetailModal
            inf={modal}
            onClose={() => setModal(null)}
            onUpdate={async (id, estado) => {
              const ok = await handleUpdate(id, estado);
              if (ok) setModal(prev => prev ? { ...prev, estado } : null);
              return ok;
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
