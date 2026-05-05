import { useEffect, useState } from 'react';
import { Wallet, Plus, ArrowDownLeft, ArrowUpRight, AlertCircle, Check } from 'lucide-react';
import { cuentaService, type Cuenta, type Movimiento } from '@/lib/cuenta';

export function MetodosPago() {
  const [cuenta, setCuenta] = useState<Cuenta | null>(null);
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showRecargar, setShowRecargar] = useState(false);
  const [monto, setMonto] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [c, m] = await Promise.all([cuentaService.getSaldo(), cuentaService.getMovimientos()]);
      setCuenta(c);
      setMovimientos(m);
    } catch {
      setError('No se pudo cargar la información de tu cuenta.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleRecargar = async () => {
    setFormError(null);
    const valor = Number(monto);
    if (!monto || valor <= 0) { setFormError('Ingresa un monto válido.'); return; }
    if (valor < 1000) { setFormError('El monto mínimo es $1.000 COP.'); return; }
    setSaving(true);
    try {
      const updated = await cuentaService.recargar(valor);
      setCuenta(updated);
      setShowRecargar(false);
      setMonto('');
      setSuccess(`Recarga de $${valor.toLocaleString('es-CO')} COP realizada.`);
      setTimeout(() => setSuccess(null), 4000);
      load();
    } catch (e: any) {
      setFormError(e?.response?.data?.message ?? 'Error al recargar.');
    } finally {
      setSaving(false);
    }
  };

  const formatCOP = (v: number) => `$${v.toLocaleString('es-CO')} COP`;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="border border-border bg-card">
        <div className="border-b border-border px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-9 bg-primary text-primary-foreground flex items-center justify-center">
              <Wallet className="size-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Portal Cliente</p>
              <h1 className="text-2xl font-bold tracking-tight">Mi Saldo</h1>
            </div>
          </div>
          <button
            onClick={() => { setShowRecargar(true); setFormError(null); setMonto(''); }}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <Plus className="size-4" /> Recargar saldo
          </button>
        </div>
        <div className="px-5 py-3">
          <p className="text-sm text-muted-foreground">Saldo prepago para cobro automático en pórticos. El sistema debita el peaje al pasar.</p>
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
        <div className="border border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground">Cargando cuenta...</div>
      ) : (
        <>
          {/* Saldo card */}
          <div className="border border-border bg-card p-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-1">Saldo disponible</p>
              <p className="text-4xl font-bold tracking-tight">{cuenta ? formatCOP(cuenta.saldo) : '—'}</p>
              {cuenta && <p className="text-xs text-muted-foreground mt-1">Actualizado: {new Date(cuenta.actualizadoEn).toLocaleString('es-CO')}</p>}
            </div>
            <Wallet className="size-12 text-muted-foreground/20" />
          </div>

          {/* Movimientos */}
          <div className="border border-border bg-card">
            <div className="border-b border-border px-5 py-3">
              <h2 className="font-semibold text-sm">Últimos movimientos</h2>
            </div>
            {movimientos.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-muted-foreground">Sin movimientos aún.</div>
            ) : (
              <div className="divide-y divide-border">
                {movimientos.map(m => (
                  <div key={m.id} className="px-5 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`size-8 flex items-center justify-center rounded-full ${m.tipo === 'recarga' ? 'bg-green-500/10' : 'bg-destructive/10'}`}>
                        {m.tipo === 'recarga'
                          ? <ArrowDownLeft className="size-4 text-green-600" />
                          : <ArrowUpRight className="size-4 text-destructive" />}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{m.concepto}</p>
                        <p className="text-xs text-muted-foreground">{new Date(m.fecha).toLocaleString('es-CO')}</p>
                      </div>
                    </div>
                    <span className={`font-mono font-bold text-sm ${m.tipo === 'recarga' ? 'text-green-600' : 'text-destructive'}`}>
                      {m.tipo === 'recarga' ? '+' : '-'}{formatCOP(m.monto)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Modal recarga */}
      {showRecargar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-card border border-border w-full max-w-sm mx-4">
            <div className="border-b border-border px-5 py-4">
              <h2 className="font-bold">Recargar saldo</h2>
              <p className="text-xs text-muted-foreground mt-0.5">El monto se acredita inmediatamente (simulado).</p>
            </div>
            <div className="px-5 py-4 flex flex-col gap-4">
              {formError && (
                <div className="flex items-center gap-2 border border-destructive/50 bg-destructive/10 text-destructive px-3 py-2 text-sm">
                  <AlertCircle className="size-4 shrink-0" /> {formError}
                </div>
              )}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Monto (COP) *</label>
                <input
                  type="number"
                  className="border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  placeholder="20000"
                  min={1000}
                  value={monto}
                  onChange={e => setMonto(e.target.value)}
                />
              </div>
              <div className="flex gap-2 flex-wrap">
                {[10000, 20000, 50000, 100000].map(v => (
                  <button key={v} onClick={() => setMonto(String(v))} className="border border-border px-3 py-1.5 text-xs font-mono hover:bg-muted transition-colors">
                    ${v.toLocaleString('es-CO')}
                  </button>
                ))}
              </div>
            </div>
            <div className="border-t border-border px-5 py-4 flex justify-end gap-3">
              <button onClick={() => setShowRecargar(false)} className="px-4 py-2 text-sm border border-border hover:bg-muted transition-colors">Cancelar</button>
              <button onClick={handleRecargar} disabled={saving} className="flex items-center gap-2 px-4 py-2 text-sm bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-colors">
                <Check className="size-4" /> {saving ? 'Recargando...' : 'Confirmar recarga'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
