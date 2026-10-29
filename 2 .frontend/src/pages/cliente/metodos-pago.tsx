import { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { CreditCard, AlertCircle, CheckCircle2, Loader2, Plus, Landmark, Wallet } from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import gsap from 'gsap';
import { CustomRadio } from '@/components/cliente/pagos/custom-radio';
import { UpdateCardForm } from '@/components/cliente/pagos/update-card-form';

// Clave publicable de Stripe: debe ser de la misma cuenta que Stripe:SecretKey del backend
const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string | undefined;
const stripePromise = stripeKey ? loadStripe(stripeKey) : null;
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5087/api';
function authHeaders() { return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }; }

export interface SavedCard {
  id: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
}

export function MetodosPago() {
  const [card, setCard] = useState<SavedCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const listItemsRef = useRef<(HTMLDivElement | null)[]>([]);

  const loadCard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(`${API_URL}/pagos/metodo-pago`, { headers: authHeaders() });
      setCard(res.data);
      if (res.data) {
        setSelectedMethod(res.data.id);
      } else {
        setSelectedMethod('new');
      }
    } catch (e: any) {
      setError('No se pudo cargar la información de pago.');
      setSelectedMethod('new');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadCard(); }, []);

  // GSAP Container and List Items Entrance
  useEffect(() => {
    if (containerRef.current && !loading) {
      gsap.fromTo(containerRef.current, 
        { opacity: 0, y: 15 }, 
        { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }
      );

      // Animate list items sequentially
      const validItems = listItemsRef.current.filter(Boolean);
      if (validItems.length > 0) {
        gsap.fromTo(validItems,
          { opacity: 0, x: -10 },
          { opacity: 1, x: 0, duration: 0.4, stagger: 0.1, ease: "power2.out", delay: 0.2 }
        );
      }
    }
  }, [loading]);

  const handleSuccess = () => {
    setSuccess("Tarjeta actualizada correctamente.");
    loadCard();
    setTimeout(() => setSuccess(null), 4000);
  };

  const getCardIcon = () => {
    // Para simplificar, usamos CreditCard genérico, pero se podría expandir con SVG por marca
    return <CreditCard className="size-6 text-primary" strokeWidth={1.5} />;
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground">
          Tus medios de pago
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Administra cómo pagas tus peajes en Free Flow.
        </p>
      </div>

      {success && (
        <div className="flex items-center gap-3 border border-success/20 bg-success/10 text-success px-5 py-4 text-sm rounded-lg mb-6">
          <CheckCircle2 className="size-5" /> 
          <span className="font-medium">{success}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 border border-error/20 bg-error/10 text-error px-5 py-4 text-sm rounded-lg mb-6">
          <AlertCircle className="size-5" /> 
          <span className="font-medium">{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="size-8 animate-spin text-primary/50 mb-4" />
          <p className="text-sm font-medium">Cargando tus medios de pago...</p>
        </div>
      ) : (
        <div ref={containerRef} className="flex flex-col gap-8">
          
          {/* Tarjetas Guardadas & Nueva Tarjeta */}
          <div>
            <h2 className="text-sm font-bold text-foreground mb-3 pl-1">Tarjetas</h2>
            <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
              
              {/* Tarjeta Existente */}
              {card && (
                <div 
                  ref={(el) => { listItemsRef.current[0] = el; }}
                  className={`p-5 flex items-center gap-4 cursor-pointer transition-colors border-b border-border/50 hover:bg-muted/30 ${selectedMethod === card.id ? 'bg-primary/5' : ''}`}
                  onClick={() => setSelectedMethod(card.id)}
                >
                  <CustomRadio checked={selectedMethod === card.id} />
                  <div className="flex items-center justify-center w-10 h-6 bg-background border border-border rounded-sm">
                    {getCardIcon()}
                  </div>
                  <div className="flex flex-col flex-1">
                    <span className="text-sm font-medium text-foreground capitalize">
                      {card.brand} **** {card.last4}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Principal • Expira {card.expMonth.toString().padStart(2, '0')}/{card.expYear}
                    </span>
                  </div>
                </div>
              )}

              {/* Opción Nueva Tarjeta */}
              <div 
                ref={(el) => { listItemsRef.current[1] = el; }}
                className={`p-5 flex flex-col transition-colors ${selectedMethod === 'new' ? 'bg-primary/5' : 'hover:bg-muted/30 cursor-pointer'}`}
                onClick={() => setSelectedMethod('new')}
              >
                <div className="flex items-center gap-4">
                  <CustomRadio checked={selectedMethod === 'new'} />
                  <div className="flex items-center justify-center w-10 h-6 border border-border border-dashed rounded-sm text-muted-foreground">
                    <Plus className="size-4" />
                  </div>
                  <span className="text-sm font-medium text-foreground">
                    Nueva tarjeta de crédito o débito
                  </span>
                </div>

                {/* Formulario que se despliega si se selecciona "new" */}
                {selectedMethod === 'new' && (
                  <div className="mt-4 ml-9">
                    <Elements stripe={stripePromise}>
                      <UpdateCardForm 
                        onCancel={() => setSelectedMethod(card ? card.id : null)} 
                        onSuccess={handleSuccess} 
                      />
                    </Elements>
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* Otros Medios de Pago */}
          <div>
            <h2 className="text-sm font-bold text-foreground mb-3 pl-1">Otros medios de pago</h2>
            <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
              
              {/* Opción PSE (Placeholder) */}
              <div 
                ref={(el) => { listItemsRef.current[2] = el; }}
                className="p-5 flex items-center gap-4 border-b border-border/50 opacity-50 cursor-not-allowed"
              >
                <CustomRadio checked={false} />
                <div className="flex items-center justify-center w-10 h-6 bg-background border border-border rounded-sm">
                  <Landmark className="size-4 text-muted-foreground" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-foreground">Transferencia bancaria (PSE)</span>
                  <span className="text-xs text-success font-medium">Próximamente</span>
                </div>
              </div>

              {/* Opción Billetera Digital (Placeholder) */}
              <div 
                ref={(el) => { listItemsRef.current[3] = el; }}
                className="p-5 flex items-center gap-4 opacity-50 cursor-not-allowed"
              >
                <CustomRadio checked={false} />
                <div className="flex items-center justify-center w-10 h-6 bg-background border border-border rounded-sm">
                  <Wallet className="size-4 text-muted-foreground" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-foreground">Billeteras digitales (Nequi, Daviplata)</span>
                  <span className="text-xs text-success font-medium">Próximamente</span>
                </div>
              </div>

            </div>
          </div>

        </div>
      )}
    </div>
  );
}

