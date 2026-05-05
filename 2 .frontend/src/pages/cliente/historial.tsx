import { useEffect, useState } from 'react';
import axios from 'axios';
import { History, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5087/api';
function authHeaders() { return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }; }

interface Transito {
  id: string; porticoId: string; placa: string;
  categoria: string; monto: number; estado: string; timestamp: string;
}

const ESTADO_BADGE: Record<string, string> = {
  cobrado:    'bg-green-500/10 text-green-600 border-green-500/30',
  pendiente:  'bg-amber-500/10 text-amber-600 border-amber-500/30',
  infraccion: 'bg-destructive/10 text-destructive border-destructive/30',
};

export function Historial() {
  const [transitos, setTransitos] = useState<Transito[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;

  const load = async (p: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(`${API_URL}/transitos/mis-transitos`, {
        headers: authHeaders(),
        params: { page: p, pageSize: PAGE_SIZE },
      });
      setTransitos(res.data);
    } catch {
      setError('No se pudo cargar el historial.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(page); }, [page]);

  const formatCOP = (v: number) => `$${v.toLocaleString('es-CO')}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="border border-border bg-card">
        <div className="border-b border-border px-5 py-3 flex items-center gap-3">
          <div className="size-9 bg-primary text-primary-foreground flex items-center justify-center">
            <History className="size-5" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Portal Cliente</p>
            <h1 className="text-2xl font-bold tracking-tight">Historial de Tránsitos</h1>
          </div>
        </div>
        <div className="px-5 py-3">
          <p className="text-sm text-muted-foreground">Registro completo de tus tránsitos por pórticos Free-Flow.</p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 border border-destructive/50 bg-destructive/10 text-destructive px-4 py-3 text-sm">
          <AlertCircle className="size-4 shrink-0" /> {error}
        </div>
      )}

      {loading ? (
        <div className="border border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground">Cargando historial...</div>
      ) : transitos.length === 0 ? (
        <div className="border border-border bg-card px-5 py-12 flex flex-col items-center gap-3 text-center">
          <History className="size-10 text-muted-foreground/30" />
          <p className="text-sm text-muted-foreground">Aún no tienes tránsitos registrados.</p>
        </div>
      ) : (
        <div className="border border-border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="px-4 py-3 text-left font-mono text-xs uppercase tracking-wider text-muted-foreground">Fecha</th>
                <th className="px-4 py-3 text-left font-mono text-xs uppercase tracking-wider text-muted-foreground">Pórtico</th>
                <th className="px-4 py-3 text-left font-mono text-xs uppercase tracking-wider text-muted-foreground">Placa</th>
                <th className="px-4 py-3 text-left font-mono text-xs uppercase tracking-wider text-muted-foreground">Cat.</th>
                <th className="px-4 py-3 text-right font-mono text-xs uppercase tracking-wider text-muted-foreground">Monto</th>
                <th className="px-4 py-3 text-right font-mono text-xs uppercase tracking-wider text-muted-foreground">Estado</th>
              </tr>
            </thead>
            <tbody>
              {transitos.map((t, i) => (
                <tr key={t.id} className={`border-b border-border last:border-0 ${i % 2 === 0 ? '' : 'bg-muted/20'}`}>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{new Date(t.timestamp).toLocaleString('es-CO')}</td>
                  <td className="px-4 py-3 font-mono text-xs">{t.porticoId}</td>
                  <td className="px-4 py-3 font-mono font-bold tracking-widest">{t.placa}</td>
                  <td className="px-4 py-3"><span className="border border-border px-1.5 py-0.5 text-xs font-mono">{t.categoria}</span></td>
                  <td className="px-4 py-3 text-right font-mono font-bold">{formatCOP(t.monto)}</td>
                  <td className="px-4 py-3 text-right">
                    <span className={`border px-2 py-0.5 text-xs font-mono capitalize ${ESTADO_BADGE[t.estado] ?? 'border-border text-muted-foreground'}`}>
                      {t.estado}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-border px-4 py-3 flex items-center justify-between">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors">
              <ChevronLeft className="size-4" /> Anterior
            </button>
            <span className="text-xs text-muted-foreground font-mono">Página {page}</span>
            <button onClick={() => setPage(p => p + 1)} disabled={transitos.length < PAGE_SIZE} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors">
              Siguiente <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
