## Estructura del repo

- `docs/`: casos de uso, guías, templates y specs. Fuente de verdad funcional.
- `prototype/`: mockup móvil del flujo PAS (Next.js, datos de ejemplo). Es una referencia visual; no se importa desde `front/` ni `backend/`.
- `front/`: aplicación real. **Next.js** (App Router, TypeScript, Tailwind v4).
- `backend/`: servicios y API (pendiente).

Cada carpeta de código tiene su propio `package.json` y se instala y despliega por separado.

## Stack

- **Front: Next.js** (versión instalada en `front/package.json`). Esta versión tiene cambios respecto de lo que conoce el modelo (por ejemplo, `middleware` ahora es `proxy`): antes de escribir código de Next, leer la guía correspondiente en `front/node_modules/next/dist/docs/`.
- **Plataforma: Supabase** (PostgreSQL, Auth, Edge Functions). Cierra el spike ERP-9. Decisión: [`docs/ADRs/ADR-004.md`](docs/ADRs/ADR-004.md).
- **Hub de aseguradoras:** Edge Functions (TypeScript/Deno), módulo de integraciones aislado (ACL + Aggregator, timeout 4 s). Go solo si ese Aggregator con circuit breaker se vuelve un cuello **medido**.
- **Acceso a datos en `front/`:** solo a través de las interfaces de `front/src/lib/`. No importar el SDK de Supabase (ni otro cliente de base) fuera de la implementación de esa interfaz. El prototipo no se importa.

## Diseño

- Figma (wireframes y diseño del ERP): https://www.figma.com/design/dqM3vmFc3i8F3FyKIqiXvD/HOM-Seguros-ERP-–-Diseño (fileKey `dqM3vmFc3i8F3FyKIqiXvD`)

## Jira

Jira es la fuente de verdad del trabajo: todo trabajo entra por un issue y deja su resultado en Jira. La política completa se carga acá abajo; la estructura (Épica → Historia → Subtarea, Tareas, etiquetas, estados) está en `docs/guia-jira.md` y se lee antes de crear o editar issues.

@docs/politica-jira.md


- Sin issue no se arranca: se propone crearlo y se espera confirmación.
- Los criterios de aceptación de una historia son el alcance; no se cambian en silencio.
- Al terminar, reflejar en Jira lo verificado y el estado, y anotar como Tarea enlazada lo que surja y no entre en el trabajo actual (con confirmación antes de crear issues).
- Si una acción en Jira queda bloqueada por permisos, avisar; no rodearla.

## Evidencia

La política completa se carga acá abajo; el detalle y lo pendiente están en `docs/politica-evidencia.md`.

@docs/politica-evidencia.md

## Riesgo

El nivel de un cambio (1 bajo, 2 medio, 3 alto) se decide por los paths que toca. El mapa y las reglas de escalamiento están en `docs/RISK.md`: leerlo antes de clasificar y no duplicarlo acá.

- Antes de abrir un PR, clasificar el cambio según `docs/RISK.md` y declarar el nivel con su motivo en la descripción.
- Si el cambio toca paths de nivel 3, avisar antes de empezar a implementar y mostrar el plan.
- Una carpeta o archivo que no está en el mapa se clasifica con Yaco antes de seguir; no se asigna solo.
- Nunca ejecutar migraciones contra producción ni usar credenciales de producción. En nivel 3, se propone y lo ejecuta una persona.
- No mergear: el agente deja el PR abierto y el merge lo decide una persona.

## Desarrollo spec-driven

Trabajamos con spec y plan antes de implementar. Antes de redactar o ejecutar una spec o un plan, leer `docs/guia-spec-driven.md` (proceso y política de uso) y partir de los templates en `docs/templates/`. Las specs y planes viven en `docs/specs/ERP-<n>-<slug>/`.

- No implementar sin spec aprobada cuando la guía la exige.
- No inventar reglas de negocio: lo no documentado va como supuesto o pregunta abierta.
- Si durante la implementación la spec resulta incompleta o incorrecta, frenar y avisar; no decidir solo.

## Flujo de trabajo

Detalle en `docs/guia-spec-driven.md` y `docs/politica-de-merges.md`; acá, las reglas para el agente.

- **Orden:** spec → plan → implementación. No se escribe código sin spec y plan aprobados (cuando la guía los exige); los tickets triviales los marca el usuario.
- **Spec y plan** empiezan con un TL;DR de máximo 10 líneas (decisiones, supuestos, riesgos, preguntas abiertas). Antes de especificar UI, mirar Figma y enlazarlo desde la spec.
- **Figma en el plan:** cada tarea de front del plan lleva el mapa a sus frames de Figma (IDs mobile y escritorio, alta fidelidad y wireframe) y el plan lista los estados que no tienen frame. Antes de ejecutar el plan (y de cada rebanada de front) se confirma con Figma que los frames existentes cubren los que el plan necesita: pantallas, estados (vacío, cargando, error, enviando), textos y variantes mobile y escritorio. Lo que falte se dibuja en Figma o se aprueba como excepción explícita del usuario; no se implementa un estado sin frame por decisión propia. Se implementa la alta fidelidad y no se toman frames obsoletos como vigentes.
- **Aprobación:** spec y plan van en PR de solo documentos y se espera la aprobación del usuario antes de mergear. La spec y el plan van en PR separados cuando la spec toca arquitectura, datos o integraciones.
- **Decisiones:** presentar una opción recomendada con su justificación y las alternativas descartadas en una línea cada una. Se decide solo lo menor (nombres, estructura interna, estilo); se consulta arquitectura, comportamiento visible al usuario, dependencias nuevas y todo lo irreversible.
- **Rebanadas:** el plan divide el trabajo en PR de máximo ~400 líneas de diff, mergeables por sí solos, con su verificación, orden y dependencias.
- **Una rama y un worktree por rebanada**, `erp-<n>-<slug>`, desde `origin/main`.
- **Solo lo que pide la rebanada:** sin cambios en archivos no relacionados ni refactores no pedidos; lo que surja se anota como Tarea de Jira (con confirmación).
- **Antes del PR:** tests, lint, typecheck y build (ver la política de merges). No modificar tests para que pasen sin avisar.
- **Desvíos:** si la implementación se desvía de la spec, se actualiza la spec en el mismo PR y se avisa; si se desvía del plan, se anota en la bitácora del plan.
- **El PR** usa la plantilla de `.github/pull_request_template.md`: enlaza ticket, spec y plan, y explica qué se verificó.
- **Limpieza:** tras el merge, avisar para eliminar el worktree y la rama; no borrarlos sin confirmación.
