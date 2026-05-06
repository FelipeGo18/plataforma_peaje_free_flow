import type { RegistroData, VehiculoData } from '@/pages/registro';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { VehiclePlateBadge } from '@/components/ui/vehicle-plate';
import { ArrowRight, ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  data: RegistroData;
  update: (d: Partial<RegistroData>) => void;
  onNext: () => void;
  onPrev: () => void;
}

const CATEGORIAS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const MARCAS = ['Chevrolet', 'Renault', 'Mazda', 'Toyota', 'Kia', 'Nissan', 'Hyundai', 'Ford', 'Volkswagen', 'Otro'];

const emptyVehiculo: VehiculoData = { placa: '', marca: '', modelo: '', anio: '', color: '', categoria: 'I' };

export function StepVehiculo({ data, update, onNext, onPrev }: Props) {
  const updateVehiculo = (index: number, partial: Partial<VehiculoData>) => {
    const copy = [...data.vehiculos];
    copy[index] = { ...copy[index], ...partial };
    update({ vehiculos: copy });
  };

  const addVehiculo = () => {
    if (data.vehiculos.length < (data.tipoPersona === 'empresa' ? 500 : 5)) {
      update({ vehiculos: [...data.vehiculos, { ...emptyVehiculo }] });
    }
  };

  const removeVehiculo = (index: number) => {
    if (data.vehiculos.length > 1) {
      update({ vehiculos: data.vehiculos.filter((_, i) => i !== index) });
    }
  };

  const isValid = data.vehiculos.every((v) => v.placa.replace(/\s/g, '').length >= 6 && v.marca && v.categoria);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Vehículos</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Registra las placas que usarán el sistema Free-Flow
          <span className="text-xs ml-1">
            (Máx. {data.tipoPersona === 'empresa' ? '500' : '5'})
          </span>
        </p>
      </div>

      {data.vehiculos.map((v, i) => (
        <div key={i} className="border border-border bg-card p-4 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider">
              Vehículo {i + 1}
            </span>
            <div className="flex items-center gap-3">
              {v.placa.replace(/\s/g, '').length >= 6 && (
                <VehiclePlateBadge plate={v.placa} size="sm" />
              )}
              {data.vehiculos.length > 1 && (
                <button onClick={() => removeVehiculo(i)} className="text-muted-foreground hover:text-error transition-colors">
                  <Trash2 className="size-4" />
                </button>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor={`placa-${i}`} direction="left">Placa</Label>
              <Input
                id={`placa-${i}`}
                placeholder="ABC 123"
                maxLength={7}
                value={v.placa}
                onChange={(e) => updateVehiculo(i, { placa: e.target.value.toUpperCase() })}
                className="font-mono font-bold tracking-wider uppercase"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`marca-${i}`} direction="left">Marca</Label>
              <select
                id={`marca-${i}`}
                value={v.marca}
                onChange={(e) => updateVehiculo(i, { marca: e.target.value })}
                className="flex h-10 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">Seleccionar</option>
                {MARCAS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`modelo-${i}`} direction="left">Modelo / Línea</Label>
              <Input id={`modelo-${i}`} placeholder="Spark GT" value={v.modelo} onChange={(e) => updateVehiculo(i, { modelo: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`anio-${i}`} direction="left">Año</Label>
              <Input id={`anio-${i}`} type="number" placeholder="2024" min="1990" max="2030" value={v.anio} onChange={(e) => updateVehiculo(i, { anio: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`color-${i}`} direction="left">Color</Label>
              <Input id={`color-${i}`} placeholder="Blanco" value={v.color} onChange={(e) => updateVehiculo(i, { color: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label direction="left">Categoría Vehicular</Label>
              <div className="flex gap-1">
                {CATEGORIAS.map((c) => (
                  <button
                    key={c}
                    onClick={() => updateVehiculo(i, { categoria: c })}
                    className={cn(
                      'flex-1 h-10 text-xs font-mono font-bold border transition-all duration-150 active:scale-[0.95]',
                      v.categoria === c
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border text-muted-foreground hover:border-muted-foreground/50',
                    )}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ))}

      <button
        onClick={addVehiculo}
        className="border border-dashed border-border p-3 flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground hover:border-muted-foreground/50 transition-colors"
      >
        <Plus className="size-4" />
        Agregar otro vehículo
      </button>

      <div className="flex flex-col sm:flex-row-reverse gap-3 pt-2">
        <Button onClick={onNext} disabled={!isValid} className="px-8 h-11 text-xs font-bold uppercase tracking-wider transition-all hover:translate-y-[-1px]">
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
