@AGENTS.md

## Notas para Claude Code

- Las guías de cada capa (`1. backend/CLAUDE.md`, `2 .frontend/CLAUDE.md`, `3. deteccion/CLAUDE.md`) se cargan al trabajar dentro de esas carpetas.
- Antes de tocar cobro, tarifas, categorías, pagos, infracciones o roles, carga la skill `reglas-negocio`.
- Agentes del proyecto en `.claude/agents/`:
  - `revisor-reglas-negocio`: revisa un diff contra `reglas_de_negocio.md`. Úsalo antes de abrir un PR que toque el dominio.
  - `backend-freeflow`: implementa cambios en el backend siguiendo la arquitectura y las políticas de autorización.
  - `frontend-freeflow`: implementa vistas y llamadas a la API siguiendo el sistema de diseño.
- Skills del proyecto en `.claude/skills/`: `reglas-negocio`, `nuevo-endpoint`, `nueva-vista`, `contrato-transito`.
- El plan de reestructuración está en `4. documentacion/diagnostico_2026-10.md` §5. Trabaja por fases y no mezcles fases en un mismo PR.
