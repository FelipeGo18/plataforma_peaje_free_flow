import { useState } from 'react';
import { Plus, CarFront, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useVehiculos } from '@/hooks/useVehiculos';
import { VehicleBentoCard } from '@/components/cliente/vehiculos/vehicle-bento-card';
import { VehicleDialog } from '@/components/cliente/vehiculos/vehicle-dialog';
import { type Vehiculo, type CreateVehiculoPayload } from '@/lib/vehiculos';
import { Skeleton } from '@/components/ui/skeleton';

export function Vehiculos() {
  const {
    vehiculos,
    isLoading,
    createVehiculo,
    isCreating,
    updateVehiculo,
    isUpdating,
    deleteVehiculo,
  } = useVehiculos();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehiculo | null>(null);

  const handleAdd = () => {
    setSelectedVehicle(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (vehicle: Vehiculo) => {
    setSelectedVehicle(vehicle);
    setIsDialogOpen(true);
  };

  const handleSubmit = async (payload: CreateVehiculoPayload) => {
    if (selectedVehicle) {
      await updateVehiculo({ id: selectedVehicle.id, payload });
    } else {
      await createVehiculo(payload);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este vehículo?')) {
      await deleteVehiculo(id);
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-48 w-full rounded-[4px]" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-muted-foreground">
            Gestiona los vehículos asociados a tu cuenta para el pago automático de peajes.
          </p>
        </div>
        <Button onClick={handleAdd} className="gap-2">
          <Plus size={16} />
          Registrar Vehículo
        </Button>
      </div>

      {vehiculos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 border border-dashed rounded-lg bg-muted/10">
          <div className="p-4 rounded-full bg-muted/20 mb-4">
            <CarFront size={40} className="text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold">No tienes vehículos registrados</h3>
          <p className="text-muted-foreground max-w-xs text-center mt-2">
            Agrega tu primer vehículo para comenzar a usar el sistema de peaje electrónico.
          </p>
          <Button variant="outline" onClick={handleAdd} className="mt-6 gap-2">
            <Plus size={16} />
            Agregar ahora
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {vehiculos.map((v) => (
            <VehicleBentoCard
              key={v.id}
              vehicle={v}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <VehicleDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        vehicle={selectedVehicle}
        onSubmit={handleSubmit}
        isSubmitting={isCreating || isUpdating}
      />
    </div>
  );
}
