import { useEffect, useState } from 'react';
import axios from 'axios';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5087/api';
function authHeaders() { return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }; }

interface Transito {
  id: string; porticoId: string; placa: string;
  categoria: string; monto: number; estado: string; timestamp: string;
  origenDeteccion: string;
}

const ESTADO_LABEL: Record<string, string> = {
  cobrado:    'Cobrado',
  pendiente:  'Pendiente',
  infraccion: 'Infracción',
};

const fmt = (v: number) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(v);

export function Transacciones() {
  const [transitos, setTransitos]         = useState<Transito[]>([]);
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState<string | null>(null);
  const [placaFiltro, setPlacaFiltro]     = useState('');
  const [estadoFiltro, setEstadoFiltro]   = useState('');
  const [page, setPage]                   = useState(1);
  const PAGE_SIZE = 10; // 10 registros por página según preferencia

  const load = async (p: number) => {
    setLoading(true); setError(null);
    try {
      const { data } = await axios.get(`${API_URL}/transitos`, {
        headers: authHeaders(),
        params: { page: p, pageSize: PAGE_SIZE, placa: placaFiltro || undefined, estado: estadoFiltro || undefined },
      });
      setTransitos(data);
    } catch { setError('No se pudo conectar con el servidor.'); }
    finally   { setLoading(false); }
  };

  useEffect(() => { setPage(1); load(1); }, [placaFiltro, estadoFiltro]);
  useEffect(() => { load(page); }, [page]);

  const cobrados    = transitos.filter(t => t.estado === 'cobrado');
  const pendientes  = transitos.filter(t => t.estado === 'pendiente').length;
  const infracciones= transitos.filter(t => t.estado === 'infraccion').length;
  const totalMonto  = cobrados.reduce((s, t) => s + t.monto, 0);

  return (
    <div className="flex flex-col lg:flex-row gap-8 h-full items-start">
      
      {/* ==================================
          PANEL LATERAL (Filtros y Métricas)
          ================================== */}
      <div className="w-full lg:w-72 flex flex-col gap-6 shrink-0">
        
        {/* Título */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Transacciones</h1>
          <p className="text-sm text-muted-foreground mt-1">Registro de tránsitos</p>
        </div>

        {/* Filtros */}
        <div className="flex flex-col gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              className="w-full h-10 rounded-md border border-border bg-background pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all uppercase tracking-wide"
              placeholder="Buscar placa..."
              value={placaFiltro}
              onChange={e => setPlacaFiltro(e.target.value.toUpperCase())}
            />
          </div>
          <select
            value={estadoFiltro}
            onChange={e => setEstadoFiltro(e.target.value)}
            className="w-full h-10 rounded-md border border-border bg-background px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all appearance-none cursor-pointer"
          >
            <option value="">Todos los estados</option>
            <option value="cobrado">Cobrado</option>
            <option value="pendiente">Pendiente</option>
            <option value="infraccion">Infracción</option>
          </select>
        </div>

        {/* Separador */}
        <div className="h-px bg-border w-full"></div>

        {/* Métricas (Verticales) */}
        {transitos.length > 0 && (
          <div className="flex flex-col gap-4">
            <div className="flex justify-between items-end">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Recaudado</p>
              <div className="text-right">
                <p className="text-2xl font-semibold text-foreground leading-none tabular-nums">{fmt(totalMonto)}</p>
                <p className="text-[11px] text-muted-foreground mt-1.5">{cobrados.length} cobrados en esta pág.</p>
              </div>
            </div>
            <div className="flex justify-between items-end">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Pendientes</p>
              <div className="text-right">
                <p className="text-2xl font-semibold text-foreground leading-none tabular-nums">{pendientes}</p>
                <p className="text-[11px] text-muted-foreground mt-1.5">Sin procesar</p>
              </div>
            </div>
            <div className="flex justify-between items-end">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Infracciones</p>
              <div className="text-right">
                <p className="text-2xl font-semibold text-foreground leading-none tabular-nums">{infracciones}</p>
                <p className="text-[11px] text-muted-foreground mt-1.5">Requieren acción</p>
              </div>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <p className="text-sm text-muted-foreground border border-border rounded-md px-4 py-3">{error}</p>
        )}
      </div>

      {/* ==================================
          ÁREA PRINCIPAL (Lista de Registros)
          ================================== */}
      <div className="flex-1 w-full flex flex-col min-h-[500px]">
        
        {/* Cabecera */}
        <div className="flex justify-between items-end mb-4 px-1">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Registros (Página {page})
          </p>
          <span className="text-[11px] text-muted-foreground border border-border px-2.5 py-1 rounded-md font-medium">
            {transitos.length} resultados
          </span>
        </div>

        {/* Contenido Tabla (Lista de Cards) */}
        {loading ? (
          <div className="flex-1 flex items-center justify-center bg-card border border-border rounded-lg min-h-[400px]">
            <p className="text-sm text-muted-foreground animate-pulse">Cargando…</p>
          </div>
        ) : transitos.length === 0 ? (
          <div className="flex-1 flex items-center justify-center bg-card border border-border rounded-lg min-h-[400px]">
            <p className="text-sm text-muted-foreground">Sin resultados con los filtros aplicados.</p>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Header de la lista */}
            <div className="grid grid-cols-[140px_1fr_80px_100px_120px] gap-4 px-5 py-2 mb-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest border-b border-border/50">
              <span>Fecha / Hora</span>
              <span>Placa</span>
              <span>Cat.</span>
              <span className="text-right">Monto</span>
              <span className="text-right">Estado</span>
            </div>

            {/* Filas tipo "Card" */}
            <div className="flex flex-col gap-1.5 overflow-auto pb-4 pr-2 custom-scrollbar">
              {transitos.map(t => (
                <div key={t.id} className="grid grid-cols-[140px_1fr_80px_100px_120px] gap-4 items-center px-4 py-2.5 bg-card border border-border/40 rounded-lg hover:border-border hover:shadow-sm hover:bg-muted/10 transition-all group">
                  {/* Fecha */}
                  <div className="flex flex-col">
                    <span className="text-xs text-foreground font-semibold">
                      {new Date(t.timestamp).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                    <span className="text-[10px] text-muted-foreground/60 font-medium">
                      {new Date(t.timestamp).toLocaleDateString('es-CO')}
                    </span>
                  </div>
                  
                  {/* Placa */}
                  <div>
                    <span className="text-xs font-bold text-foreground tracking-widest bg-muted/30 px-1.5 py-0.5 rounded border border-border/50">
                      {t.placa}
                    </span>
                  </div>
                  
                  {/* Categoría */}
                  <div>
                    <span className="text-[10px] font-medium text-muted-foreground border border-border/60 rounded px-1.5 py-0.5">
                      {t.categoria}
                    </span>
                  </div>
                  
                  {/* Monto */}
                  <div className="text-right">
                    <span className="text-xs font-semibold text-foreground tabular-nums">
                      {fmt(t.monto)}
                    </span>
                  </div>
                  
                  {/* Estado */}
                  <div className="text-right flex justify-end">
                    <div className="flex items-center border border-border/40 bg-muted/20 px-2 py-0.5 rounded">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground group-hover:text-foreground transition-colors">
                        {ESTADO_LABEL[t.estado] ?? t.estado}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Paginación */}
        {!loading && transitos.length > 0 && (
          <div className="mt-4 pt-4 border-t border-border/50 flex items-center justify-between">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 disabled:opacity-30 transition-colors uppercase tracking-wider font-semibold border border-transparent hover:border-border/50"
            >
              <ChevronLeft className="size-3.5" /> Anterior
            </button>
            <button
              onClick={() => setPage(p => p + 1)}
              disabled={transitos.length < PAGE_SIZE}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 disabled:opacity-30 transition-colors uppercase tracking-wider font-semibold border border-transparent hover:border-border/50"
            >
              Siguiente <ChevronRight className="size-3.5" />
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
