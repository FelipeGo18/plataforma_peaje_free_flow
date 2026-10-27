import { motion } from 'motion/react';
import { Car, Calendar, Settings, Trash2, Edit3, Truck, Bus, Bike } from 'lucide-react';
import { VehiclePlateBadge } from '@/components/ui/vehicle-plate';
import { type Vehiculo } from '@/lib/vehiculos';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface VehicleBentoCardProps {
  vehicle: Vehiculo;
  onEdit: (vehicle: Vehiculo) => void;
  onDelete: (id: string) => void;
  className?: string;
}

// Ícono según la categoría tarifaria (MOTO, I–V, IE_*).
const categoryIcons: Record<string, typeof Car> = {
  MOTO: Bike,
  I: Car,
  II: Bus,
  III: Truck,
  IV: Truck,
  V: Truck,
  IE_ESCOLAR: Bus,
  IE_CARGA_PESADA: Truck,
  IE_EXTRA_DIM: Truck,
};

export function VehicleBentoCard({ vehicle, onEdit, onDelete, className }: VehicleBentoCardProps) {
  const CategoryIcon = categoryIcons[vehicle.categoria] || Car;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -4 }}
      className={cn(
        "group relative flex flex-col justify-between overflow-hidden border border-border bg-card p-6 shadow-sm transition-all hover:shadow-md rounded-[4px]",
        className
      )}
    >
      {/* Background Accent */}
      <div className="absolute -right-4 -top-4 h-24 w-24 opacity-[0.03] transition-opacity group-hover:opacity-[0.07]">
        <CategoryIcon size={96} />
      </div>

      <div className="space-y-4">
        <div className="flex items-start justify-between">
          <VehiclePlateBadge plate={vehicle.placa} size="md" />
          <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-primary"
              onClick={() => onEdit(vehicle)}
            >
              <Edit3 size={16} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              onClick={() => onDelete(vehicle.id)}
            >
              <Trash2 size={16} />
            </Button>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-bold tracking-tight text-foreground uppercase">
            {vehicle.marca} {vehicle.modelo}
          </h3>
          <p className="text-sm text-muted-foreground">
            {vehicle.anio} • Categoría {vehicle.categoria}
          </p>
          {!vehicle.categoriaVerificada && (
            <p className="mt-1 text-xs font-medium text-warning">
              Categoría por verificar: se cobra como I hasta que un operador la confirme.
            </p>
          )}
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between border-t border-border pt-4">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-widest">
          <Settings size={12} className="text-primary" />
          <span>Sistema Operativo</span>
        </div>
        {!vehicle.activo && (
          <span className="text-[10px] font-bold uppercase tracking-tighter text-destructive">
            Inactivo
          </span>
        )}
      </div>
    </motion.div>
  );
}
