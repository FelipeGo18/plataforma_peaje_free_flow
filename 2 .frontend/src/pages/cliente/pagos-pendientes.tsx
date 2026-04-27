import { useState, useEffect } from 'react';
import { AlertBanner } from '@/components/ui/alert-banner';
import { VehiclePlateBadge } from '@/components/ui/vehicle-plate';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { AlertTriangle, Clock, CheckCircle2, Loader2, XCircle, CreditCard, PartyPopper } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';

interface PendingTransit {
  id: number;
  fecha: string;
  peaje: string;
  placa: string;
  categoria: string;
  monto: number;
  horasRestantes: number;
}

const PENDIENTES: PendingTransit[] = [
  { id: 1, fecha: '27 Abr 2026 — 06:15', peaje: 'Peaje Chusacá', placa: 'ABC123', categoria: 'I', monto: 12400, horasRestantes: 58 },
  { id: 2, fecha: '26 Abr 2026 — 14:30', peaje: 'Peaje Mondoñedo', placa: 'XYZ789', categoria: 'II', monto: 18600, horasRestantes: 22 },
  { id: 3, fecha: '25 Abr 2026 — 09:10', peaje: 'Peaje Los Patios', placa: 'ABC123', categoria: 'I', monto: 15200, horasRestantes: 8 },
];

function formatMoney(n: number) {
  return '$' + n.toLocaleString('es-CO');
}

function getTimeColor(hours: number): string {
  if (hours > 48) return 'text-success';
  if (hours > 24) return 'text-warning';
  return 'text-error';
}

function getTimeBadgeVariant(hours: number): 'secondary' | 'outline' | 'destructive' {
  if (hours > 48) return 'secondary';
  if (hours > 24) return 'outline';
  return 'destructive';
}

function CountdownTimer({ horasRestantes }: { horasRestantes: number }) {
  const [secs, setSecs] = useState(horasRestantes * 3600);

  useEffect(() => {
    const t = setInterval(() => setSecs((s) => Math.max(s - 1, 0)), 1000);
    return () => clearInterval(t);
  }, []);

  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;

  return (
    <span className={cn('font-mono font-bold tabular-nums', getTimeColor(h))}>
      {String(h).padStart(2, '0')}:{String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
    </span>
  );
}

export function PagosPendientes() {
  const [items, setItems] = useState(PENDIENTES);
  const [payingId, setPayingId] = useState<number | null>(null);
  const [payState, setPayState] = useState<'confirm' | 'processing' | 'success' | 'error'>('confirm');
  const [payError, setPayError] = useState('');

  const payingItem = items.find((t) => t.id === payingId);

  const handlePay = async () => {
    setPayState('processing');
    await new Promise((r) => setTimeout(r, 1500 + Math.random() * 1000));

    if (Math.random() < 0.8) {
      setPayState('success');
      setTimeout(() => {
        setItems((prev) => prev.filter((t) => t.id !== payingId));
        setPayingId(null);
        setPayState('confirm');
      }, 1500);
    } else {
      setPayState('error');
      const errors = [
        'Tarjeta declinada. Intenta con otro medio de pago.',
        'Fondos insuficientes. Recarga tu saldo.',
        'Error temporal. Intenta de nuevo.',
      ];
      setPayError(errors[Math.floor(Math.random() * errors.length)]);
    }
  };

  const totalPendiente = items.reduce((s, t) => s + t.monto, 0);
  const urgentes = items.filter((t) => t.horasRestantes < 24).length;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pagos Pendientes</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Tránsitos sin cobrar dentro de la ventana de 72 horas (RF-020)
        </p>
      </div>

      {items.length === 0 ? (
        /* Empty state */
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="border border-success/20 bg-success/5 p-12 flex flex-col items-center gap-4 text-center">
          <PartyPopper className="size-12 text-success" />
          <div>
            <p className="text-lg font-bold text-success">¡Estás al día!</p>
            <p className="text-sm text-muted-foreground mt-1">No tienes pagos pendientes. Sigue disfrutando del peaje sin parar.</p>
          </div>
        </motion.div>
      ) : (
        <>
          {/* Urgency alert */}
          {urgentes > 0 && (
            <AlertBanner
              variant="danger"
              icon={AlertTriangle}
              title={`${urgentes} tránsito${urgentes > 1 ? 's' : ''} con menos de 24 horas`}
              description="Si no pagas antes de que expire el plazo, se generará una infracción y se reportará al SIMIT."
            />
          )}

          {/* Summary bar */}
          <div className="flex items-center justify-between border border-border bg-card p-4">
            <div className="flex items-center gap-4">
              <div>
                <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Total pendiente</span>
                <p className="text-xl font-bold font-mono">{formatMoney(totalPendiente)}</p>
              </div>
              <Separator orientation="vertical" className="h-10" />
              <div>
                <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Tránsitos</span>
                <p className="text-xl font-bold font-mono">{items.length}</p>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="border border-border bg-card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground uppercase tracking-wider">
                  <th className="px-4 py-2.5 text-left font-semibold">Fecha</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Peaje</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Placa</th>
                  <th className="px-4 py-2.5 text-center font-semibold">Cat.</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Monto</th>
                  <th className="px-4 py-2.5 text-center font-semibold">Tiempo Restante</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Acción</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {items.map((t, i) => (
                    <motion.tr
                      key={t.id}
                      layout
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ delay: i * 0.04, duration: 0.2 }}
                      className="border-b border-border last:border-b-0 hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        <Clock className="size-3 inline mr-1.5 -mt-0.5" />{t.fecha}
                      </td>
                      <td className="px-4 py-3 font-medium whitespace-nowrap">{t.peaje}</td>
                      <td className="px-4 py-3"><VehiclePlateBadge plate={t.placa} size="sm" /></td>
                      <td className="px-4 py-3 text-center">
                        <Badge variant="outline" className="font-mono text-xs">{t.categoria}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold">{formatMoney(t.monto)}</td>
                      <td className="px-4 py-3 text-center">
                        <CountdownTimer horasRestantes={t.horasRestantes} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          onClick={() => { setPayingId(t.id); setPayState('confirm'); }}
                          className="active:scale-[0.97] transition-transform"
                        >
                          Pagar
                        </Button>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Payment dialog */}
      <Dialog open={payingId !== null} onOpenChange={(open) => { if (!open) { setPayingId(null); setPayState('confirm'); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirmar Pago</DialogTitle>
            <DialogDescription>Se debitará de tu método de pago registrado</DialogDescription>
          </DialogHeader>

          <AnimatePresence mode="wait">
            {payState === 'confirm' && payingItem && (
              <motion.div key="confirm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col gap-4 py-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <VehiclePlateBadge plate={payingItem.placa} size="sm" />
                    <span className="text-sm">{payingItem.peaje}</span>
                  </div>
                  <span className="text-lg font-mono font-bold">{formatMoney(payingItem.monto)}</span>
                </div>
                <Separator />
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CreditCard className="size-4" />
                  <span>Tarjeta terminada en ****4242</span>
                </div>
              </motion.div>
            )}

            {payState === 'processing' && (
              <motion.div key="proc" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-8 flex flex-col items-center gap-3">
                <Loader2 className="size-8 text-primary animate-spin" />
                <p className="text-sm font-medium">Procesando pago...</p>
              </motion.div>
            )}

            {payState === 'success' && (
              <motion.div key="ok" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="py-8 flex flex-col items-center gap-3">
                <CheckCircle2 className="size-10 text-success" />
                <p className="text-sm font-semibold text-success">¡Pago exitoso!</p>
              </motion.div>
            )}

            {payState === 'error' && (
              <motion.div key="err" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-4 flex flex-col gap-3">
                <div className="flex items-start gap-2 border border-error/20 bg-error/5 p-3">
                  <XCircle className="size-4 text-error shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-error">Pago rechazado</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{payError}</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <DialogFooter>
            {payState === 'confirm' && (
              <Button onClick={handlePay} className="w-full h-10 font-semibold active:scale-[0.98] transition-transform">
                Confirmar Pago de {payingItem ? formatMoney(payingItem.monto) : ''}
              </Button>
            )}
            {payState === 'error' && (
              <Button onClick={() => setPayState('confirm')} className="w-full h-10 active:scale-[0.98] transition-transform">
                Reintentar
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
