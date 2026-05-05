import { useEffect, useState } from 'react';
import axios from 'axios';
import { CreditCard, AlertCircle, Check, Clock } from 'lucide-react';
import { cuentaService } from '@/lib/cuenta';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5087/api';
function authHeaders() { return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }; }

interface Transito {
  id: string;
  porticoId: string;
  placa: string;
  categoria: string;
  monto: number;
  estado: string;
  timestamp: string;
}

export function PagosPendientes() {
  const [transitos, setTransitos] = useState<Transito[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagando, setPagando] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(`${API_URL}/transitos/mis-transitos`, { headers: authHeaders() });
      const pendientes = (res.data as Transito[]).filter(t => t.estado === 'pendiente');
      const hace72h = new Date(Date.now() - 72 * 3600000);
      setTransitos(pendientes.filter(t => new Date(t.timestamp) > hace72h));
    } catch {
      setError('No se pudieron cargar los pagos pendientes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handlePagar = async (t: Transito) => {
    setPagando(t.id);
    setError(null);
    try {
      await cuentaService.recargar(-t.monto);
      setSuccess(`Pago de $${t.monto.toLocaleString('es-CO')} COP procesado.`);
      setTimeout(() => setSuccess(null), 4000);
      load();
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'Saldo insuficiente. Recarga tu saldo primero.');
    } finally {
      setPagando(null);
    }
  };

  const formatCOP = (v: number) => `$${v.toLocaleString('es-CO')} COP`;

  const horasRestantes = (ts: string) => {
    const diff = 72 - (Date.now() - new Date(ts).getTime()) / 3600000;
    if (diff <= 0) return 'Vencido';
    return `${Math.floor(diff)}h restantes`;
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="border border-border bg-card">
        <div className="border-b border-border px-5 py-3 flex items-center gap-3">
          <div className="size-9 bg-primary text-primary-foreground flex items-center justify-center">
            <CreditCard className="size-5" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Portal Cliente</p>
            <h1 className="text-2xl font-bold tracking-tight">Pagos Pendientes</h1>
          </div>
        </div>
        <div className="px-5 py-3">
          <p className="text-sm text-muted-foreground">
            Tránsitos sin cobrar. Tienes 72 horas para pagar antes de que se genere una infracción.
          </p>
        </div>
      </div>

      {success && (
        <div className="flex items-center gap-2 border border-green-500/50 bg-green-500/10 text-green-600 px-4 py-3 text-sm">
          <Check className="size-4 shrink-0" /> {success}
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 border border-destructive/50 bg-destructive/10 text-destructive px-4 py-3 text-sm">
          <AlertCircle className="size-4 shrink-0" /> {error}
        </div>
      )}

      {loading ? (
        <div className="border border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground">
          Cargando...
        </div>
      ) : transitos.length === 0 ? (
        <div className="border border-border bg-card px-5 py-12 flex flex-col items-center gap-3 text-center">
          <Check className="size-10 text-green-500/40" />
          <p className="text-sm text-muted-foreground">No tienes pagos pendientes. ¡Todo al día!</p>
        </div>
      ) : (
        <div className="border border-border bg-card divide-y divide-border">
          {transitos.map(t => (
            <div key={t.id} className="px-5 py-4 flex items-center justify-between gap-4 flex-wrap">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold tracking-widest">{t.placa}</span>
                  <span className="border border-border px-2 py-0.5 text-xs font-mono">CAT {t.categoria}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {t.porticoId} · {new Date(t.timestamp).toLocaleString('es-CO')}
                </p>
                <div className="flex items-center gap-1 text-xs text-amber-500">
                  <Clock className="size-3" /> {horasRestantes(t.timestamp)}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-mono font-bold text-sm">{formatCOP(t.monto)}</span>
                <button
                  onClick={() => handlePagar(t)}
                  disabled={pagando === t.id}
                  className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 text-sm hover:bg-primary/90 disabled:opacity-60 transition-colors"
                >
                  <Check className="size-4" />
                  {pagando === t.id ? 'Procesando...' : 'Pagar ahora'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}