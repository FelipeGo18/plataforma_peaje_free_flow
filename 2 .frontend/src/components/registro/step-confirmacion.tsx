import { useState } from 'react';
import type { RegistroData } from '@/pages/registro';
import { Button } from '@/components/ui/button';
import { VehiclePlateBadge } from '@/components/ui/vehicle-plate';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, Loader2, CheckCircle2, User, Car, CreditCard, Shield } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

interface Props {
  data: RegistroData;
  onPrev: () => void;
  onComplete: () => void;
}

export function StepConfirmacion({ data, onPrev, onComplete }: Props) {
  const [accepted, setAccepted] = useState(false);
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    setCreating(true);
    await new Promise((r) => setTimeout(r, 2000));
    onComplete();
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Confirmación</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Revisa tus datos antes de crear la cuenta
        </p>
      </div>

      {/* Summary cards */}
      <div className="flex flex-col gap-4">
        {/* Personal data */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }} className="border border-border bg-card p-4 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider">
            <User className="size-3.5" /> Datos Personales
          </div>
          <Separator />
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div><span className="text-muted-foreground">Tipo:</span> <span className="font-medium">{data.tipoPersona === 'natural' ? 'Persona Natural' : 'Empresa'}</span></div>
            <div><span className="text-muted-foreground">Nombre:</span> <span className="font-medium">{data.nombre}</span></div>
            <div><span className="text-muted-foreground">{data.tipoPersona === 'empresa' ? 'NIT' : 'Cédula'}:</span> <span className="font-medium font-mono">{data.documento}</span></div>
            <div><span className="text-muted-foreground">Email:</span> <span className="font-medium">{data.email}</span></div>
          </div>
        </motion.div>

        {/* Vehicles */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="border border-border bg-card p-4 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider">
            <Car className="size-3.5" /> Vehículos ({data.vehiculos.length})
          </div>
          <Separator />
          {data.vehiculos.map((v, i) => (
            <div key={i} className="flex items-center gap-3 text-sm">
              <VehiclePlateBadge plate={v.placa} size="sm" />
              <span>{v.marca} {v.modelo} — Cat. {v.categoria}</span>
            </div>
          ))}
        </motion.div>

        {/* Payment */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="border border-border bg-card p-4 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider">
            <CreditCard className="size-3.5" /> Método de Pago
          </div>
          <Separator />
          <div className="text-sm">
            {data.metodoPago === 'tarjeta' && data.tarjeta && (
              <span>Tarjeta terminada en <span className="font-mono font-bold">{data.tarjeta.numero.slice(-4)}</span></span>
            )}
            {data.metodoPago === 'pse' && <span>PSE — Débito bancario</span>}
            {data.metodoPago === 'prepago' && <span>Saldo prepago</span>}
          </div>
        </motion.div>

        {/* RUNT */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="border border-success/20 bg-success/5 p-4 flex items-center gap-2">
          <CheckCircle2 className="size-4 text-success shrink-0" />
          <span className="text-sm text-success font-semibold">Validación RUNT aprobada</span>
        </motion.div>
      </div>

      {/* Terms */}
      <label className="flex items-start gap-3 cursor-pointer group">
        <input
          type="checkbox"
          checked={accepted}
          onChange={(e) => setAccepted(e.target.checked)}
          className="mt-1 size-4 accent-primary cursor-pointer"
        />
        <span className="text-xs text-muted-foreground leading-relaxed">
          Acepto la <a href="#" className="text-primary underline underline-offset-2">Política de Tratamiento de Datos Personales</a> (Ley 1581 de 2012)
          y autorizo el débito automático por el uso del sistema de peaje Free-Flow conforme a los términos y condiciones del servicio.
        </span>
      </label>

      {/* Actions */}
      <div className="flex gap-3">
        <Button variant="outline" onClick={onPrev} disabled={creating} className="h-11 active:scale-[0.98] transition-transform">
          <ArrowLeft className="size-4 mr-1" /> Atrás
        </Button>
        <Button
          onClick={handleCreate}
          disabled={!accepted || creating}
          className="flex-1 h-11 font-semibold active:scale-[0.98] transition-transform"
        >
          {creating ? (
            <>
              <Loader2 className="size-4 mr-2 animate-spin" />
              Creando cuenta...
            </>
          ) : (
            <>
              <Shield className="size-4 mr-1" />
              Crear Cuenta
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
