import { useQuery } from '@tanstack/react-query';
import { categoriasService } from '@/lib/vehiculos';

/** Catálogo de categorías del backend. Cambia muy poco: se cachea por toda la sesión. */
export function useCategorias() {
  return useQuery({
    queryKey: ['categorias'],
    queryFn: categoriasService.getCatalogo,
    staleTime: Infinity,
  });
}
