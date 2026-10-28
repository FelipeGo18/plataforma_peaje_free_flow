import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { VehiclePlateBadge } from '@/components/ui/vehicle-plate';
import { useCategorias } from '@/hooks/useCategorias';
import { vehiculosService } from '@/lib/vehiculos';

const QUERY_KEY = ['vehiculos', 'por-verificar'];

/**
 * Vehículos registrados con categoría exenta (MOTO, oficial, diplomático) que se cobran como I
 * hasta que un operador confirme la categoría (RN-10).
 */
export function VerificacionVehiculos() {
  const queryClient = useQueryClient();
  const { data: categorias } = useCategorias();
  const [seleccion, setSeleccion] = useState<Record<string, string>>({});

  const porVerificar = useQuery({ queryKey: QUERY_KEY, queryFn: vehiculosService.getPorVerificar });

  const verificar = useMutation({
    mutationFn: ({ id, categoria }: { id: string; categoria: string }) => vehiculosService.verificarCategoria(id, categoria),
    onSuccess: (v) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      toast.success(`Categoría de ${v.placa} confirmada: ${v.categoria}`);
    },
    onError: (e: unknown) => {
      const mensaje = axios.isAxiosError(e) ? e.response?.data?.message : undefined;
      toast.error(mensaje ?? 'No se pudo verificar la categoría.');
    },
  });

  if (porVerificar.isLoading) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  if (porVerificar.isError) return <p className="text-sm text-destructive">No se pudo cargar la lista de vehículos por verificar.</p>;

  const vehiculos = porVerificar.data ?? [];
  if (vehiculos.length === 0)
    return <p className="text-sm text-muted-foreground">No hay categorías pendientes de verificar.</p>;

  return (
    <div className="border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Placa</TableHead>
            <TableHead>Vehículo</TableHead>
            <TableHead>Declarada</TableHead>
            <TableHead>Confirmar como</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {vehiculos.map((v) => {
            const elegida = seleccion[v.id] ?? v.categoria;
            return (
              <TableRow key={v.id}>
                <TableCell><VehiclePlateBadge plate={v.placa} size="sm" /></TableCell>
                <TableCell>{v.marca} {v.modelo} · <span className="font-mono">{v.anio}</span></TableCell>
                <TableCell className="font-mono">{v.categoria}</TableCell>
                <TableCell>
                  <select
                    className="h-8 border border-border bg-background px-2 text-sm font-mono"
                    value={elegida}
                    onChange={(e) => setSeleccion((s) => ({ ...s, [v.id]: e.target.value }))}
                  >
                    {(categorias ?? []).map((c) => (
                      <option key={c.codigo} value={c.codigo}>{c.codigo} — {c.nombre}</option>
                    ))}
                  </select>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    disabled={verificar.isPending}
                    onClick={() => verificar.mutate({ id: v.id, categoria: elegida })}
                  >
                    Confirmar
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
