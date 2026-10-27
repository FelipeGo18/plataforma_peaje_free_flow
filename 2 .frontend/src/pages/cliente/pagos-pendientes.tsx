import { useEffect, useState } from 'react';
import axios from 'axios';
import { CreditCard, AlertCircle, Check, Camera } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { transitosService, type Transito } from '@/lib/transitos';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5087/api';
function authHeaders() { return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }; }

const cop = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

/** Texto del plazo de pago posterior (72 h, RN-18). */
function plazo(venceEn?: string | null) {
  if (!venceEn) return null;
  const restanteMs = new Date(venceEn).getTime() - Date.now();
  if (restanteMs <= 0) return 'Plazo vencido: se intentará un débito automático o pasará a infracción.';
  const horas = Math.floor(restanteMs / 3_600_000);
  return `Paga antes del ${new Date(venceEn).toLocaleString('es-CO')} (${horas} h) para evitar la infracción.`;
}

export function PagosPendientes() {
  const [pendientes, setPendientes] = useState<Transito[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const misTransitos = await transitosService.getMios();
      // Solo mostramos los pendientes
      setPendientes(misTransitos.filter(t => t.estado === 'pendiente'));
    } catch {
      setError('No se pudieron cargar los pagos pendientes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const pagar = async (id: string) => {
    try {
      setLoading(true);
      setError(null);
      await axios.post(`${API_URL}/pagos/pagar-transito/${id}`, {}, { headers: authHeaders() });
      // Si fue exitoso, recargar la lista
      await load();
      alert('Pago realizado con tu saldo o tu tarjeta guardada.');
    } catch (e: any) {
      setError(e?.response?.data?.message || 'No se pudo realizar el pago. Verifica tu método de pago.');
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pagos Pendientes</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Tránsitos registrados que no pudieron ser cobrados automáticamente de tu tarjeta o saldo.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 border border-destructive/50 bg-destructive/10 text-destructive px-4 py-3 text-sm rounded">
          <AlertCircle className="size-4" /> {error}
        </div>
      )}

      {loading ? (
        <div className="border border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground rounded">
          Cargando...
        </div>
      ) : pendientes.length === 0 ? (
        <div className="border border-border bg-card px-5 py-12 flex flex-col items-center gap-3 text-center rounded">
          <Check className="size-10 text-green-500/40" />
          <p className="text-sm font-medium">Estás al día</p>
          <p className="text-xs text-muted-foreground">No tienes pagos pendientes registrados en nuestro sistema.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {pendientes.map((p) => (
            <div key={p.id} className="border border-border bg-card rounded p-4 flex flex-col sm:flex-row gap-4 justify-between sm:items-center">
              <div className="flex gap-4 items-center">
                <div className="shrink-0 h-16 w-24 bg-muted border border-border flex items-center justify-center rounded overflow-hidden relative group">
                  {p.imagenUrl ? (
                    <>
                      <img src={p.imagenUrl} alt="Foto placa" className="w-full h-full object-cover" />
                      <a href={p.imagenUrl} target="_blank" rel="noreferrer" className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Camera className="size-4 text-white" />
                      </a>
                    </>
                  ) : (
                    <span className="text-[10px] text-muted-foreground">Sin foto</span>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-lg uppercase tracking-wider">{p.placa}</span>
                    <span className="text-xs border border-amber-500/30 bg-amber-500/10 text-amber-600 px-2 py-0.5 rounded-full font-semibold uppercase">
                      Pendiente
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1 font-mono">
                    Pórtico: {p.porticoId} • {new Date(p.timestamp).toLocaleString('es-CO')}
                  </div>
                  {plazo(p.venceEn) && (
                    <div className="text-xs text-warning mt-1">{plazo(p.venceEn)}</div>
                  )}
                </div>
              </div>
              <div className="flex flex-col sm:items-end gap-2">
                <span className="text-lg font-bold font-mono">{cop.format(p.monto)}</span>
                <Button onClick={() => pagar(p.id)} size="sm" className="w-full sm:w-auto h-8 text-xs font-bold uppercase tracking-wider">
                  <CreditCard className="size-3 mr-1.5" /> Pagar Ahora
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}