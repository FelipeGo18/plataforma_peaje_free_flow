---
name: nueva-vista
description: Receta para agregar una vista, sección o formulario en el frontend React de la plataforma de peaje (2 .frontend/) - servicio de API en lib/, hook de TanStack Query, componente con el sistema de diseño Industrial Highway y registro en la página del rol. Úsala al crear o rehacer una pantalla del portal de cliente, operador o sysadmin.
---

# Nueva vista en el frontend

Rutas relativas a `2 .frontend/src/`.

## 1. Ubica la vista

- Cada rol tiene una página apilada: `pages/cliente/index.tsx`, `pages/operador/index.tsx`, `pages/sysadmin/index.tsx`. Una sección nueva es un componente en `pages/<rol>/<seccion>.tsx` que se agrega a ese `index.tsx`.
- Si de verdad necesita ruta propia, agrégala en `router.tsx` dentro del bloque `RequireRole` del rol que corresponda.
- Recuerda: `RequireRole` solo oculta navegación. Verifica que el endpoint del backend tenga la autorización correcta (skill `nuevo-endpoint`).

## 2. Servicio de API (`lib/<modulo>.ts`)

```ts
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5087/api';
const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('auth_token')}` });

export interface Recurso {
  id: string;
  // tipos exactos de la respuesta (camelCase, como los DTO del backend)
}

export const recursoService = {
  getAll: async (): Promise<Recurso[]> =>
    (await axios.get(`${API_URL}/recurso`, { headers: authHeaders() })).data,
};
```

Si el módulo ya tiene servicio, agrega la función ahí. No llames a `supabase.from(...)` para datos de negocio.

## 3. Hook (`hooks/use<Modulo>.ts`)

Copia la forma de `hooks/useVehiculos.ts`: `queryKey` exportada, `useQuery` para leer, `useMutation` para escribir con `invalidateQueries` y `toast.success` / `toast.error(error.response?.data?.message ?? 'mensaje')`.

## 4. Componente

Checklist de diseño (`4. documentacion/design.md`):

- [ ] Colores por variables CSS (`bg-background`, `text-muted-foreground`, `border-border`); nada en hex.
- [ ] Sin degradados; sin `shadow-md`/`shadow-lg` (máximo `shadow-sm` en modo claro).
- [ ] `rounded-none` o `rounded-sm`.
- [ ] Datos en pares clave/valor en grilla; tablas con `components/ui/table.tsx`.
- [ ] Placas con `components/ui/vehicle-plate.tsx`; UUID, fechas, horas y montos con `font-mono`.
- [ ] Montos: `new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })`.
- [ ] Estados de carga (`components/ui/skeleton.tsx`), vacío y error.
- [ ] Operador/sysadmin: sin animaciones. Cliente/landing: animaciones con `motion/react` ≤ 300 ms y respetando `prefers-reduced-motion`.
- [ ] Textos en español.
- [ ] Categorías desde el backend, no desde una lista local.

## 5. Verificación

```bash
cd "2 .frontend"
pnpm build
pnpm lint
```

Si puedes, levanta `pnpm dev` y revisa la vista en ambos temas (claro y oscuro) y a 375 px de ancho.
