# Frontend — React + TypeScript

Lee primero el [`AGENTS.md`](../AGENTS.md) raíz. El sistema de diseño completo está en [`4. documentacion/design.md`](<../4. documentacion/design.md>) ("Industrial Highway").

## Stack

React 19 · TypeScript 6 (`strict`) · Vite 8 · Tailwind CSS 4 (`@tailwindcss/vite`) · shadcn estilo `base-nova` sobre Base UI · React Router 7 · TanStack Query 5 · Axios · `@microsoft/signalr` (feed en vivo) · react-hook-form + zod · sonner (toasts, `<Toaster />` montado en `App.tsx`) · GSAP + Lenis (solo zonas de cliente y landing) · hls.js (video).

## Comandos

```bash
cd "2 .frontend"
pnpm install
pnpm dev        # http://localhost:5173
pnpm build          # vite build (no revisa tipos): debe pasar antes de cualquier PR
pnpm exec tsc -b    # tipos: hay 13 errores previos; no agregues nuevos
pnpm lint           # hay 70 errores previos; no agregues nuevos
```

Solo `pnpm`. Versiones exactas en `package.json`, sin `^` (`rules/package_management.md`).

## Estructura

```
src/
├── router.tsx            # Todas las rutas. Cada rol es una ruta protegida con RequireRole
├── App.tsx               # QueryClient, ThemeProvider, SessionExpirationGate
├── layouts/              # public, cliente, operador, sysadmin, authenticated
├── pages/
│   ├── cliente/          # index.tsx apila las secciones del portal del cliente
│   ├── operador/         # index.tsx apila monitoreo, transacciones, infracciones, tarifas, hardware
│   ├── sysadmin/         # usuarios-staff (los demás son placeholders)
│   └── legal/, login.tsx, register.tsx, perfil.tsx, landing.tsx
├── components/
│   ├── ui/               # shadcn + primitivos propios (vehicle-plate, stat-card, stepper…)
│   ├── landing/, pqr/, cliente/, auth/, layout/
├── hooks/                # Hooks de datos con TanStack Query (useVehiculos, use-pqrs)
├── lib/                  # Clientes de API por módulo (auth, cuenta, vehiculos, staff, pqr, session)
└── providers/theme-provider.tsx
```

Alias `@/` → `src/`.

## Cómo pedir datos

- **El backend es la única puerta a los datos de negocio.** Usa `VITE_API_URL` (por defecto `http://localhost:5087/api`) con el JWT de `localStorage.auth_token`.
- Patrón actual: un servicio en `lib/<modulo>.ts` con funciones `axios` + un hook en `hooks/use<Modulo>.ts` con `useQuery`/`useMutation`, invalidación por `queryKey` y `toast` en éxito y error. Sigue `hooks/useVehiculos.ts` como ejemplo.
- **No consultes tablas de Supabase directo desde el navegador** para datos de negocio. Solo `lib/pqr.ts` lo sigue haciendo; es deuda a migrar, no un patrón a copiar.
- El feed en vivo del operador usa `hooks/useTransitosEnVivo.ts`: carga inicial por `GET /api/transitos` y nuevos tránsitos por el hub (`/hubs/transitos`, evento `NuevoTransito`, método `JoinOperadores`). El hub exige JWT y rol de staff.
- Tipos y llamadas de tránsitos en `lib/transitos.ts`.
- Supabase en el frontend solo se usa para Auth (login OAuth, sesión).

## Roles y rutas

- `RequireRole` protege por rol leído de `localStorage.user_rol`. Es solo navegación: **la seguridad la pone el backend**.
- Roles que existen hoy en la UI: `cliente`, `operador`, `sysadmin`. Los roles de negocio son `cliente`, `operador`, `supervisor`, `autoridad`, `superadmin` (RN-30). Al agregar vistas de staff, no asumas que `sysadmin` es el único rol administrativo.
- `getRedirectByRol` (en `lib/auth.ts`) define el inicio de cada rol.

## Reglas de UI (resumen de `design.md`)

1. Colores solo por variables CSS (`bg-background`, `text-primary`, `var(--…)`). Nunca hex en componentes.
2. Sin degradados. Sin `shadow-md`/`shadow-lg`; en modo claro máximo `shadow-sm`. En modo oscuro la separación es por borde de 1 px.
3. Bordes `rounded-none` o `rounded-sm`. Nada de `rounded-full` en botones ni tarjetas.
4. Datos clave/valor en grilla, nunca listas con viñetas dentro de tarjetas.
5. **Placas, UUID, fechas, horas y montos en fuente mono** (`font-mono`, JetBrains Mono). Para placas usa `components/ui/vehicle-plate.tsx`.
6. Tema por defecto: claro en cliente, oscuro en operador y sysadmin. Respetar `prefers-color-scheme`.
7. **Operador y sysadmin sin animaciones** (solo transiciones CSS de hover/focus ≤ 150 ms). GSAP y Lenis solo en landing y portal del cliente; respetar `prefers-reduced-motion`.
8. Textos de la interfaz en español.

## Reglas de dominio en la UI

- Montos en COP con `Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })`.
- El catálogo de categorías viene del backend: `hooks/useCategorias.ts` (`GET /api/categorias`). No mantengas listas locales.
- Categorías exentas (`MOTO`, `IE_OFICIAL`, `IE_DIPLOMATICO`) quedan "por verificar" (`vehiculo.categoriaVerificada = false`) y se cobran como I hasta que un operador las confirme en "Categorías por verificar" (`pages/operador/verificacion-vehiculos.tsx`).
- Estados de tránsito para mostrar: `cobrado` (con `pagadoCon`), `exento`, `pendiente` (con `venceEn`), `infraccion`, `revertido`.
- Estados de infracción y transiciones válidas: ver `reglas_de_negocio.md` §2.2. El backend responde 409 con el motivo si la transición no es válida: muéstralo con `toast.error`.
- Nunca guardes datos de tarjeta: Stripe Elements los tokeniza (`pages/cliente/metodos-pago.tsx`).

## Trampas conocidas

- `/register` renderiza `LoginPage` en `router.tsx`.
- `pages/operador/tarifas.tsx` tiene sus propias descripciones de categorías (`CATEGORIAS_DESC`), coherentes con el catálogo; si cambias el catálogo, revísalas.
- Hay dos reproductores de video (`LiveVideoPlayer.tsx` WebRTC y `LiveVideoPlayerHLS.tsx`); el que se usa en monitoreo es HLS.
- `framer-motion` y `motion` están instalados a la vez; usa `motion` si necesitas animación en el portal del cliente.
- Las carpetas `.agents/`, `.trae/` y `.windsurf/` son copias de skills para otras herramientas; no son código de la app.
