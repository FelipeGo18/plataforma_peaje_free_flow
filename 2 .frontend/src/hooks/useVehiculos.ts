import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { vehiculosService, type CreateVehiculoPayload, type Vehiculo } from '@/lib/vehiculos';
import { toast } from 'sonner';

export const VEHICULOS_QUERY_KEY = ['vehiculos'];

export function useVehiculos() {
  const queryClient = useQueryClient();

  // GET ALL
  const vehiculosQuery = useQuery({
    queryKey: VEHICULOS_QUERY_KEY,
    queryFn: vehiculosService.getAll,
  });

  // CREATE
  const createMutation = useMutation({
    mutationFn: vehiculosService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: VEHICULOS_QUERY_KEY });
      toast.success('Vehículo registrado correctamente');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Error al registrar el vehículo');
    },
  });

  // UPDATE
  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CreateVehiculoPayload }) =>
      vehiculosService.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: VEHICULOS_QUERY_KEY });
      toast.success('Vehículo actualizado correctamente');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Error al actualizar el vehículo');
    },
  });

  // DELETE
  const deleteMutation = useMutation({
    mutationFn: vehiculosService.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: VEHICULOS_QUERY_KEY });
      toast.success('Vehículo eliminado correctamente');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Error al eliminar el vehículo');
    },
  });

  return {
    vehiculos: vehiculosQuery.data ?? [],
    isLoading: vehiculosQuery.isLoading,
    isError: vehiculosQuery.isError,
    error: vehiculosQuery.error,
    createVehiculo: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateVehiculo: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    deleteVehiculo: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  };
}
