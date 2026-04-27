import { useState } from 'react';
import { useNavigate, Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { Stepper, type StepperStep } from '@/components/ui/stepper';
import { StepDatos } from '@/components/registro/step-datos';
import { StepVehiculo } from '@/components/registro/step-vehiculo';
import { StepRunt } from '@/components/registro/step-runt';
import { StepPago } from '@/components/registro/step-pago';
import { StepConfirmacion } from '@/components/registro/step-confirmacion';
import { motion, AnimatePresence } from 'motion/react';

export interface RegistroData {
  // Step 1
  tipoPersona: 'natural' | 'empresa';
  nombre: string;
  documento: string;
  email: string;
  telefono: string;
  password: string;
  // Step 2
  vehiculos: VehiculoData[];
  // Step 3
  runtValidado: boolean;
  // Step 4
  metodoPago: 'tarjeta' | 'pse' | 'prepago';
  tarjeta?: { numero: string; nombre: string; fecha: string; cvv: string };
  pagoAprobado: boolean;
}

export interface VehiculoData {
  placa: string;
  marca: string;
  modelo: string;
  anio: string;
  color: string;
  categoria: string;
}

const STEPS: StepperStep[] = [
  { id: 1, label: 'Datos' },
  { id: 2, label: 'Vehículo' },
  { id: 3, label: 'RUNT' },
  { id: 4, label: 'Pago' },
  { id: 5, label: 'Confirmar' },
];

const initialData: RegistroData = {
  tipoPersona: 'natural',
  nombre: '',
  documento: '',
  email: '',
  telefono: '',
  password: '',
  vehiculos: [{ placa: '', marca: '', modelo: '', anio: '', color: '', categoria: 'I' }],
  runtValidado: false,
  metodoPago: 'tarjeta',
  pagoAprobado: false,
};

export function RegistroPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [data, setData] = useState<RegistroData>(initialData);

  const next = () => setStep((s) => Math.min(s + 1, 5));
  const prev = () => setStep((s) => Math.max(s - 1, 1));
  const update = (partial: Partial<RegistroData>) => setData((d) => ({ ...d, ...partial }));

  const handleComplete = () => {
    navigate('/cliente/dashboard');
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top bar */}
      <div className="border-b border-border bg-card">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-4">
          <Link
            to="/"
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors duration-150 group"
          >
            <ArrowLeft className="size-4 group-hover:-translate-x-1 transition-transform duration-150" />
            <span className="hidden sm:inline">Volver</span>
          </Link>
          <div className="flex items-center gap-2">
            <div className="size-7 bg-primary flex items-center justify-center rounded-sm">
              <span className="text-primary-foreground font-bold text-xs font-mono">FF</span>
            </div>
            <span className="font-bold uppercase tracking-widest text-sm">Registro</span>
          </div>
        </div>
      </div>

      {/* Stepper */}
      <div className="border-b border-border bg-card/50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-5">
          <Stepper steps={STEPS} currentStep={step} />
        </div>
      </div>

      {/* Step content */}
      <div className="flex-1 flex items-start justify-center py-8 px-4 sm:px-6">
        <div className="w-full max-w-xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
            >
              {step === 1 && <StepDatos data={data} update={update} onNext={next} />}
              {step === 2 && <StepVehiculo data={data} update={update} onNext={next} onPrev={prev} />}
              {step === 3 && <StepRunt data={data} update={update} onNext={next} onPrev={prev} />}
              {step === 4 && <StepPago data={data} update={update} onNext={next} onPrev={prev} />}
              {step === 5 && <StepConfirmacion data={data} onPrev={prev} onComplete={handleComplete} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
