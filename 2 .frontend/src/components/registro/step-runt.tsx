import { useState } from 'react';
import type { RegistroData } from '@/pages/registro';
import { Button } from '@/components/ui/button';
import { VehiclePlateBadge } from '@/components/ui/vehicle-plate';
import { ArrowRight, ArrowLeft, Loader2, CheckCircle2, XCircle, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  data: RegistroData;
  update: (d: Partial<RegistroData>) => void;
  onNext: () => void;
  onPrev: () => void;
}

type ValidationState = 'idle' | 'loading' | 'success' | 'error';

export function StepRunt({ data, update, onNext, onPrev }: Props) {
  const [state, setState] = useState<ValidationState>(data.runtValidado ? 'success' : 'idle');
  const [errorMsg, setErrorMsg] = useState('');

  const simulateRunt = async () => {
    setState('loading');
    setErrorMsg('');

    // Simulate API delay (2-3s)
    await new Promise((r) => setTimeout(r, 2000 + Math.random() * 1000));

    // 90% success, 10% failure
    if (Math.random() < 0.9) {
      setState('success');
      update({ runtValidado: true });
    } else {
      setState('error');
      setErrorMsg('No se encontraron datos para esta placa en el RUNT. Verifica que la información sea correcta.');
      update({ runtValidado: false });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Validación RUNT</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Verificaremos los datos de tus vehículos contra el Registro Único Nacional de Tránsito
        </p>
      </div>

      {/* Vehicle list to validate */}
      <div className="border border-border bg-card p-5 flex flex-col gap-4">
        <div className="flex items-center gap-2 text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider">
          <ShieldCheck className="size-4" />
          Vehículos a validar
        </div>

        {data.vehiculos.map((v, i) => (
          <div key={i} className="flex items-center gap-3 border-b border-border pb-3 last:border-b-0 last:pb-0">
            <VehiclePlateBadge plate={v.placa} size="sm" />
            <div className="flex-1 min-w-0">
              <span className="text-sm font-medium">{v.marca} {v.modelo}</span>
              <span className="text-xs text-muted-foreground ml-2">Cat. {v.categoria}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Validation area */}
      <AnimatePresence mode="wait">
        {state === 'idle' && (
          <motion.div
            key="idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="border border-dashed border-border p-8 flex flex-col items-center gap-3 text-center"
          >
            <ShieldCheck className="size-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Presiona el botón para conectar con el RUNT y validar tus vehículos
            </p>
            <Button onClick={simulateRunt} className="mt-2 h-11 px-8 font-semibold active:scale-[0.98] transition-transform">
              Validar en RUNT
            </Button>
          </motion.div>
        )}

        {state === 'loading' && (
          <motion.div
            key="loading"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="border border-primary/20 bg-primary/5 p-8 flex flex-col items-center gap-4"
          >
            <Loader2 className="size-10 text-primary animate-spin" />
            <div className="text-center">
              <p className="text-sm font-semibold">Conectando con el RUNT...</p>
              <p className="text-xs text-muted-foreground mt-1">Verificando datos del vehículo en tiempo real</p>
            </div>
            <div className="w-48 h-1 bg-muted rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-primary"
                initial={{ width: '0%' }}
                animate={{ width: '90%' }}
                transition={{ duration: 2.5, ease: 'linear' }}
              />
            </div>
          </motion.div>
        )}

        {state === 'success' && (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="border border-primary/20 bg-primary/5 p-6 flex flex-col gap-3"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-5 text-primary" />
              <span className="text-sm font-semibold text-primary">Vehículo verificado exitosamente</span>
            </div>
            {data.vehiculos.map((v, i) => (
              <div key={i} className="flex items-center gap-3 ml-7 text-sm">
                <VehiclePlateBadge plate={v.placa} size="sm" />
                <span className="text-muted-foreground">{v.marca} {v.modelo} ({v.anio || 'S/A'}) — <strong>Cat. {v.categoria}</strong></span>
              </div>
            ))}
          </motion.div>
        )}

        {state === 'error' && (
          <motion.div
            key="error"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="border border-error/20 bg-error/5 p-6 flex flex-col gap-3"
          >
            <div className="flex items-center gap-2">
              <XCircle className="size-5 text-error" />
              <span className="text-sm font-semibold text-error">Error en la validación</span>
            </div>
            <p className="text-sm text-muted-foreground ml-7">{errorMsg}</p>
            <Button onClick={simulateRunt} variant="outline" className="ml-7 w-fit active:scale-[0.98] transition-transform">
              Reintentar
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col sm:flex-row-reverse gap-3 pt-2">
        <Button onClick={onNext} disabled={!data.runtValidado} className="px-8 h-11 text-xs font-bold uppercase tracking-wider transition-all hover:translate-y-[-1px]">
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
