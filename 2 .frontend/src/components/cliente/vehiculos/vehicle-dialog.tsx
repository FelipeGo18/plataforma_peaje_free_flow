import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { type Vehiculo, type CreateVehiculoPayload } from '@/lib/vehiculos';
import { useCategorias } from '@/hooks/useCategorias';

interface VehicleDialogProps {
  vehicle?: Vehiculo | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: CreateVehiculoPayload) => Promise<void>;
  isSubmitting: boolean;
}

const MARCAS = ['Chevrolet', 'Renault', 'Mazda', 'Toyota', 'Kia', 'Nissan', 'Hyundai', 'Ford', 'Volkswagen', 'Otro'];

export function VehicleDialog({
  vehicle,
  open,
  onOpenChange,
  onSubmit,
  isSubmitting,
}: VehicleDialogProps) {
  const [formData, setFormData] = useState<CreateVehiculoPayload>({
    placa: '',
    marca: '',
    modelo: '',
    anio: new Date().getFullYear(),
    categoria: 'I',
    rfidTag: '',
  });
  const { data: categorias } = useCategorias();
  const categoriaSeleccionada = categorias?.find((c) => c.codigo === formData.categoria);

  useEffect(() => {
    if (vehicle) {
      setFormData({
        placa: vehicle.placa,
        marca: vehicle.marca,
        modelo: vehicle.modelo,
        anio: vehicle.anio,
        categoria: vehicle.categoria,
        rfidTag: vehicle.rfidTag ?? '',
      });
    } else {
      setFormData({
        placa: '',
        marca: '',
        modelo: '',
        anio: new Date().getFullYear(),
        categoria: 'I',
        rfidTag: '',
      });
    }
  }, [vehicle, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(formData);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{vehicle ? 'Editar Vehículo' : 'Registrar Vehículo'}</DialogTitle>
            <DialogDescription>
              {vehicle
                ? 'Modifica los datos del vehículo asociado a tu cuenta.'
                : 'Ingresa la información del nuevo vehículo para asociarlo a tu cuenta.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="placa">Placa</Label>
              <Input
                id="placa"
                placeholder="ABC123"
                value={formData.placa}
                onChange={(e) => setFormData({ ...formData, placa: e.target.value.toUpperCase() })}
                required
                className="font-mono uppercase"
                maxLength={6}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="marca">Marca</Label>
                <Select
                  value={formData.marca}
                  onValueChange={(value) => setFormData({ ...formData, marca: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar" />
                  </SelectTrigger>
                  <SelectContent>
                    {MARCAS.map((m) => (
                      <SelectItem key={m} value={m}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="categoria">Categoría</Label>
                <Select
                  value={formData.categoria}
                  onValueChange={(value) => setFormData({ ...formData, categoria: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Cat" />
                  </SelectTrigger>
                  <SelectContent>
                    {(categorias ?? []).map((c) => (
                      <SelectItem key={c.codigo} value={c.codigo}>
                        {c.codigo} — {c.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {categoriaSeleccionada?.requiereVerificacion && (
                  <p className="text-xs text-muted-foreground">
                    Categoría exenta: se cobra como categoría I hasta que un operador la verifique.
                  </p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="modelo">Modelo / Línea</Label>
                <Input
                  id="modelo"
                  placeholder="Spark"
                  value={formData.modelo}
                  onChange={(e) => setFormData({ ...formData, modelo: e.target.value })}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="anio">Año</Label>
                <Input
                  id="anio"
                  type="number"
                  value={formData.anio}
                  onChange={(e) => setFormData({ ...formData, anio: parseInt(e.target.value) })}
                  required
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="rfidTag">Tag RFID (opcional)</Label>
              <Input
                id="rfidTag"
                placeholder="E28068940000501B9A0B0C29"
                value={formData.rfidTag ?? ''}
                onChange={(e) => setFormData({ ...formData, rfidTag: e.target.value.toUpperCase() })}
              />
              <p className="text-[11px] text-muted-foreground">
                Código EPC impreso en tu sticker RFID. Permite cobro automático al pasar.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Guardando...' : 'Guardar Cambios'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
