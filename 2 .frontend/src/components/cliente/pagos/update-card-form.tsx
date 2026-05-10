import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import gsap from 'gsap';
import { useTheme } from '@/providers/theme-provider';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5087/api';
function authHeaders() { return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }; }

export function UpdateCardForm({ onCancel, onSuccess }: { onCancel: () => void, onSuccess: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (formRef.current) {
      gsap.fromTo(formRef.current, 
        { height: 0, opacity: 0 }, 
        { height: 'auto', opacity: 1, duration: 0.4, ease: "power2.out" }
      );
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setLoading(true);
    setError(null);

    try {
      const resSetup = await axios.post(`${API_URL}/pagos/create-setup-intent`, {}, { headers: authHeaders() });
      const clientSecret = resSetup.data.clientSecret;

      const cardElement = elements.getElement(CardElement);
      if (!cardElement) return;

      const { error: stripeError, setupIntent } = await stripe.confirmCardSetup(clientSecret, {
        payment_method: { card: cardElement }
      });

      if (stripeError) {
        throw new Error(stripeError.message ?? "Error validando la tarjeta en Stripe");
      }

      if (setupIntent && setupIntent.payment_method) {
        await axios.post(`${API_URL}/pagos/update-payment-method`, {
          paymentMethodId: setupIntent.payment_method
        }, { headers: authHeaders() });

        onSuccess();
      }
    } catch (err: any) {
      const backendMessage = err.response?.data?.details || err.response?.data?.message;
      setError(backendMessage || err.message || 'Ocurrió un error inesperado al actualizar la tarjeta.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="overflow-hidden flex flex-col gap-4 pt-4 border-t border-border/50">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">
          Ingresa los datos de tu nueva tarjeta. Esta reemplazará tu método de pago actual para los cobros de peaje.
        </p>
      </div>
      
      {error && (
        <div className="flex items-center gap-2 border border-error/50 bg-error/10 text-error px-4 py-3 text-sm rounded-lg">
          <AlertCircle className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="p-4 bg-background border border-input rounded-lg focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/50 transition-colors">
        <CardElement options={{
          style: {
            base: {
              fontSize: '16px',
              color: isDark ? '#E5E5E5' : '#1C1917', 
              '::placeholder': { color: isDark ? '#A3A3A3' : '#6B7280' },
              fontFamily: 'monospace',
              iconColor: '#EA580C',
            },
            invalid: { color: isDark ? '#FCA5A5' : '#991B1B', iconColor: isDark ? '#FCA5A5' : '#991B1B' },
          },
        }} />
      </div>

      <div className="flex gap-3 justify-end mt-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={loading} className="rounded-full">
          Cancelar
        </Button>
        <Button type="submit" disabled={!stripe || loading} className="min-w-32 rounded-full">
          {loading ? (
            <div className="flex items-center gap-2">
              <Loader2 className="size-4 animate-spin" /> Guardando...
            </div>
          ) : "Guardar Tarjeta"}
        </Button>
      </div>
    </form>
  );
}
