import { useState } from 'react';
import type { RegistroData } from '@/pages/registro';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { ArrowRight, ArrowLeft, CreditCard, Landmark, Wallet, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';

interface Props {
  data: RegistroData;
  update: (d: Partial<RegistroData>) => void;
  onNext: () => void;
  onPrev: () => void;
}

type PayState = 'form' | 'processing' | 'success' | 'error';

const PAYMENT_ERRORS = [
  { msg: 'Tarjeta declinada por el banco emisor. Intenta con otra tarjeta.', weight: 10 },
  { msg: 'Fondos insuficientes. Verifica tu saldo e intenta de nuevo.', weight: 5 },
  { msg: 'Tarjeta expirada. Actualiza tu medio de pago.', weight: 5 },
];

function getRandomError(): string {
  const total = PAYMENT_ERRORS.reduce((s, e) => s + e.weight, 0);
  let r = Math.random() * total;
  for (const e of PAYMENT_ERRORS) {
    r -= e.weight;
    if (r <= 0) return e.msg;
  }
  return PAYMENT_ERRORS[0].msg;
}

export function StepPago({ data, update, onNext, onPrev }: Props) {
  const [payState, setPayState] = useState<PayState>(data.pagoAprobado ? 'success' : 'form');
  const [errorMsg, setErrorMsg] = useState('');
  const [cardFlipped, setCardFlipped] = useState(false);

  const tarjeta = data.tarjeta || { numero: '', nombre: '', fecha: '', cvv: '' };
  const updateCard = (p: Partial<typeof tarjeta>) => update({ tarjeta: { ...tarjeta, ...p } });

  const formatCardNumber = (v: string) => {
    const nums = v.replace(/\D/g, '').slice(0, 16);
    return nums.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiry = (v: string) => {
    const nums = v.replace(/\D/g, '').slice(0, 4);
    if (nums.length > 2) return nums.slice(0, 2) + '/' + nums.slice(2);
    return nums;
  };

  const simulatePayment = async () => {
    setPayState('processing');
    setErrorMsg('');
    await new Promise((r) => setTimeout(r, 1500 + Math.random() * 1000));

    // 80% success, 20% failure
    if (Math.random() < 0.8) {
      setPayState('success');
      update({ pagoAprobado: true });
    } else {
      setPayState('error');
      setErrorMsg(getRandomError());
      update({ pagoAprobado: false });
    }
  };

  const cardValid = tarjeta.numero.replace(/\s/g, '').length === 16 &&
    tarjeta.nombre.trim().length > 0 &&
    tarjeta.fecha.length === 5 &&
    tarjeta.cvv.length >= 3;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Método de Pago</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Asocia un medio de pago para el débito automático del peaje
        </p>
      </div>

      {/* Payment type selector */}
      <div className="flex gap-2">
        {[
          { val: 'tarjeta' as const, label: 'Tarjeta', icon: CreditCard },
          { val: 'pse' as const, label: 'PSE', icon: Landmark },
          { val: 'prepago' as const, label: 'Prepago', icon: Wallet },
        ].map(({ val, label, icon: Icon }) => (
          <button
            key={val}
            onClick={() => update({ metodoPago: val })}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 border p-3 text-sm font-medium transition-all duration-150 active:scale-[0.98]',
              data.metodoPago === val
                ? 'border-primary bg-primary/5 text-foreground'
                : 'border-border text-muted-foreground hover:border-muted-foreground/50',
            )}
          >
            <Icon className="size-4 shrink-0" />
            {label}
          </button>
        ))}
      </div>

      {data.metodoPago === 'tarjeta' && (
        <AnimatePresence mode="wait">
          {(payState === 'form' || payState === 'error') && (
            <motion.div key="card-form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col gap-5">
              {/* Visual credit card */}
              <div className="relative h-48 w-full max-w-sm mx-auto" style={{ perspective: '1000px' }}>
                <motion.div
                  animate={{ rotateY: cardFlipped ? 180 : 0 }}
                  transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
                  className="absolute inset-0"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {/* Front */}
                  <div className="absolute inset-0 bg-gradient-to-br from-neutral-800 to-neutral-950 p-5 flex flex-col justify-between text-white" style={{ backfaceVisibility: 'hidden' }}>
                    <div className="flex items-center justify-between">
                      <div className="size-10 bg-amber-400/80 rounded-sm" />
                      <CreditCard className="size-6 text-white/50" />
                    </div>
                    <div>
                      <p className="font-mono text-lg tracking-[0.2em]">
                        {tarjeta.numero || '•••• •••• •••• ••••'}
                      </p>
                      <div className="flex justify-between mt-3">
                        <span className="text-xs text-white/70 uppercase tracking-wider">
                          {tarjeta.nombre || 'NOMBRE TITULAR'}
                        </span>
                        <span className="text-xs text-white/70 font-mono">
                          {tarjeta.fecha || 'MM/AA'}
                        </span>
                      </div>
                    </div>
                  </div>
                  {/* Back */}
                  <div className="absolute inset-0 bg-gradient-to-br from-neutral-950 to-neutral-800 flex flex-col text-white" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
                    <div className="h-12 bg-neutral-700 mt-6" />
                    <div className="flex items-center gap-3 px-5 mt-4">
                      <div className="flex-1 h-8 bg-neutral-200 rounded-sm flex items-center justify-end px-3">
                        <span className="font-mono text-sm text-neutral-800 font-bold">{tarjeta.cvv || '•••'}</span>
                      </div>
                    </div>
                    <p className="text-[10px] text-white/40 px-5 mt-auto mb-4">Autorizo débito automático por uso de peaje Free-Flow</p>
                  </div>
                </motion.div>
              </div>

              {/* Error message */}
              {payState === 'error' && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="border border-error/20 bg-error/5 p-3 flex items-start gap-2"
                >
                  <XCircle className="size-4 text-error shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-error">Pago rechazado</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{errorMsg}</p>
                  </div>
                </motion.div>
              )}

              {/* Form fields */}
              <div className="grid gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="card-num" direction="left">Número de Tarjeta</Label>
                  <Input
                    id="card-num"
                    placeholder="4242 4242 4242 4242"
                    value={tarjeta.numero}
                    onChange={(e) => updateCard({ numero: formatCardNumber(e.target.value) })}
                    className="font-mono tracking-wider"
                    onFocus={() => setCardFlipped(false)}
                    maxLength={19}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="card-name" direction="left">Nombre del Titular</Label>
                  <Input
                    id="card-name"
                    placeholder="FELIPE GONZÁLEZ"
                    value={tarjeta.nombre}
                    onChange={(e) => updateCard({ nombre: e.target.value.toUpperCase() })}
                    onFocus={() => setCardFlipped(false)}
                    className="uppercase tracking-wider"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="card-exp" direction="left">Vencimiento</Label>
                    <Input
                      id="card-exp"
                      placeholder="MM/AA"
                      value={tarjeta.fecha}
                      onChange={(e) => updateCard({ fecha: formatExpiry(e.target.value) })}
                      onFocus={() => setCardFlipped(false)}
                      maxLength={5}
                      className="font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="card-cvv" direction="left">CVV</Label>
                    <Input
                      id="card-cvv"
                      type="password"
                      placeholder="•••"
                      maxLength={4}
                      value={tarjeta.cvv}
                      onChange={(e) => updateCard({ cvv: e.target.value.replace(/\D/g, '') })}
                      onFocus={() => setCardFlipped(true)}
                      onBlur={() => setCardFlipped(false)}
                      className="font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <Button onClick={simulatePayment} disabled={!cardValid} className="px-8 h-11 text-xs font-bold uppercase tracking-wider">
                  Verificar Tarjeta
                </Button>
              </div>
            </motion.div>
          )}

          {payState === 'processing' && (
            <motion.div key="processing" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="border border-primary/20 bg-primary/5 p-8 flex flex-col items-center gap-4">
              <Loader2 className="size-10 text-primary animate-spin" />
              <p className="text-sm font-semibold">Procesando pago de prueba...</p>
              <p className="text-xs text-muted-foreground">Conectando con la pasarela de pagos</p>
            </motion.div>
          )}

          {payState === 'success' && (
            <motion.div key="success" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="border border-primary/20 bg-primary/5 p-6 flex items-start gap-3">
              <CheckCircle2 className="size-5 text-primary shrink-0" />
              <div>
                <p className="text-sm font-semibold text-primary">Tarjeta verificada exitosamente</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Terminada en {tarjeta.numero.slice(-4)} — Se realizará débito automático al cruzar el peaje
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {data.metodoPago === 'pse' && (
        <div className="border border-dashed border-border p-8 flex flex-col items-center gap-3 text-center">
          <Landmark className="size-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Serás redirigido a tu banco para autorizar el débito automático</p>
          <Button onClick={() => { update({ pagoAprobado: true }); }} className="mt-2 active:scale-[0.98]">Conectar con PSE</Button>
        </div>
      )}

      {data.metodoPago === 'prepago' && (
        <div className="border border-dashed border-border p-8 flex flex-col items-center gap-3 text-center">
          <Wallet className="size-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Podrás recargar saldo desde tu dashboard después del registro</p>
          <Button onClick={() => { update({ pagoAprobado: true }); }} className="mt-2 active:scale-[0.98]">Usar Saldo Prepago</Button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row-reverse gap-3 pt-4">
        <Button onClick={onNext} disabled={!data.pagoAprobado} className="px-8 h-11 text-xs font-bold uppercase tracking-wider transition-all hover:translate-y-[-1px]">
          Continuar
          <ArrowRight className="size-3.5 ml-1" />
        </Button>
        <Button variant="outline" onClick={onPrev} className="px-6 h-11 text-xs font-bold uppercase tracking-wider border-border text-muted-foreground hover:text-foreground hover:bg-accent transition-all">
          <ArrowLeft className="size-3.5 mr-1" /> Atrás
        </Button>
      </div>
    </div>
  );
}
