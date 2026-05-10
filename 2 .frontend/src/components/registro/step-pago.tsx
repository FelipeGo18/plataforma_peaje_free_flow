import { useState } from 'react';
import type { RegistroData } from '@/pages/registro';
import { Button } from '@/components/ui/button';
import { ArrowRight, ArrowLeft, CreditCard, Landmark, Wallet, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';

// TODO: Reemplazar con clave publicable real de Stripe
const stripePromise = loadStripe('pk_test_TYooMQauvdEDq54NiTphI7jx');

interface Props {
  data: RegistroData;
  update: (d: Partial<RegistroData>) => void;
  onNext: () => void;
  onPrev: () => void;
}

function CheckoutForm({ data, update }: Props) {
  const stripe = useStripe();
  const elements = useElements();
  const [payState, setPayState] = useState<'form' | 'processing' | 'success' | 'error'>(data.pagoAprobado ? 'success' : 'form');
  const [errorMsg, setErrorMsg] = useState('');

  const simulatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setPayState('processing');
    setErrorMsg('');

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) return;

    // Crear PaymentMethod sin SetupIntent (el backend lo asociará después al registrar)
    const { error, paymentMethod } = await stripe.createPaymentMethod({
      type: 'card',
      card: cardElement,
      billing_details: {
        name: data.nombre || 'Usuario Free Flow',
        email: data.email || undefined,
      },
    });

    if (error) {
      setPayState('error');
      setErrorMsg(error.message ?? 'Error al validar la tarjeta');
      update({ pagoAprobado: false });
    } else {
      setPayState('success');
      // Guardar el id del payment method para enviarlo al backend al completar registro
      update({ 
        pagoAprobado: true,
        tarjeta: { 
          numero: `**** **** **** ${paymentMethod.card?.last4}`, 
          nombre: data.nombre, 
          fecha: `${paymentMethod.card?.exp_month}/${paymentMethod.card?.exp_year}`, 
          cvv: '***',
          // @ts-ignore - Guardamos el paymentMethodId para el submit final
          paymentMethodId: paymentMethod.id 
        } 
      });
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      <AnimatePresence mode="wait">
        {(payState === 'form' || payState === 'error') && (
          <motion.div key="card-form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col gap-5">
            {payState === 'error' && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="border border-error/20 bg-error/5 p-3 flex items-start gap-2">
                <XCircle className="size-4 text-error shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-error">Validación rechazada</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{errorMsg}</p>
                </div>
              </motion.div>
            )}

            <form onSubmit={simulatePayment} className="grid gap-6">
              <div className="space-y-3 p-4 border border-border rounded-md bg-card">
                <label className="text-sm font-medium leading-none">Datos de la Tarjeta</label>
                <div className="p-3 bg-background border border-input rounded-md">
                  <CardElement options={{
                    style: {
                      base: {
                        fontSize: '16px',
                        color: '#424770',
                        '::placeholder': { color: '#aab7c4' },
                        fontFamily: 'monospace',
                      },
                      invalid: { color: '#9e2146' },
                    },
                  }} />
                </div>
                <p className="text-xs text-muted-foreground">La tarjeta se guardará de forma segura en Stripe para cobros automáticos futuros.</p>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={!stripe} className="px-8 h-11 text-xs font-bold uppercase tracking-wider">
                  Verificar Tarjeta
                </Button>
              </div>
            </form>
          </motion.div>
        )}

        {payState === 'processing' && (
          <motion.div key="processing" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="border border-primary/20 bg-primary/5 p-8 flex flex-col items-center gap-4">
            <Loader2 className="size-10 text-primary animate-spin" />
            <p className="text-sm font-semibold">Validando tarjeta con Stripe...</p>
            <p className="text-xs text-muted-foreground">Conectando con la pasarela segura</p>
          </motion.div>
        )}

        {payState === 'success' && (
          <motion.div key="success" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="border border-primary/20 bg-primary/5 p-6 flex items-start gap-3">
            <CheckCircle2 className="size-5 text-primary shrink-0" />
            <div>
              <p className="text-sm font-semibold text-primary">Tarjeta validada exitosamente</p>
              <p className="text-xs text-muted-foreground mt-1">
                La tarjeta ha sido validada. Completa el registro para activar el débito automático.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function StepPago(props: Props) {
  const { data, update, onNext, onPrev } = props;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Método de Pago</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Asocia un medio de pago para el débito automático del peaje
        </p>
      </div>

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
        <Elements stripe={stripePromise}>
          <CheckoutForm {...props} />
        </Elements>
      )}

      {data.metodoPago === 'pse' && (
        <div className="border border-dashed border-border p-8 flex flex-col items-center gap-3 text-center">
          <Landmark className="size-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Serás redirigido a tu banco para autorizar el débito automático</p>
          <Button onClick={() => update({ pagoAprobado: true })} className="mt-2 active:scale-[0.98]">Conectar con PSE</Button>
        </div>
      )}

      {data.metodoPago === 'prepago' && (
        <div className="border border-dashed border-border p-8 flex flex-col items-center gap-3 text-center">
          <Wallet className="size-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Podrás recargar saldo desde tu dashboard después del registro</p>
          <Button onClick={() => update({ pagoAprobado: true })} className="mt-2 active:scale-[0.98]">Usar Saldo Prepago</Button>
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
