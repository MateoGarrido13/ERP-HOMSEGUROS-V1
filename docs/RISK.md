# Política de riesgo por paths

| | |
|---|---|
| **Estado** | Provisoria: vigente hasta hablarla con el resto del equipo |
| **Acordada** | 2026-12-04 (Yaco10) |
| **Autor** | Yaco10 con IA |
| **Complementa** | [`politica-evidencia.md`](politica-evidencia.md) (define los niveles y la evidencia que exige cada uno) y [`politica-de-merges.md`](politica-de-merges.md) (cuándo se mergea y quién aprueba) |

## Por qué existe

[`politica-evidencia.md`](politica-evidencia.md) define qué es el nivel 1, 2 y 3. Este documento dice **qué paths del repo caen en cada nivel**, para que el nivel de un PR se decida por los archivos que toca y no de memoria. No repite las definiciones ni la evidencia de cada nivel: las leés allá.

Los paths son los que existen en el repo al 2026-12-04. Los marcados «a confirmar» son una propuesta que todavía no aprobó nadie del equipo.

## Cómo se clasifica un PR

1. Listá los archivos del PR: `git diff --name-only origin/main...HEAD`.
2. Buscá cada archivo en el mapa de abajo.
3. El nivel del PR es **el más alto** de los archivos que toca.
4. Aplicá las reglas de escalamiento.
5. Declará el nivel y el porqué en la descripción del PR (campo «Nivel de riesgo» de la plantilla).

## Reglas de escalamiento

- **El nivel de un PR es el más alto de los archivos que toca.**
- **Ante la duda, el nivel más alto.**
- **Sube un nivel** (hasta el 3) si se cumple alguna de estas:
  - no hay un test que detecte una regresión en lo que cambia;
  - agrega una dependencia;
  - toca un contrato público (API de las Edge Functions, esquema y políticas RLS de la base, formato de configuración);
  - supera ~400 líneas de diff. Un PR así se parte (ver [`politica-de-merges.md`](politica-de-merges.md)); si no se puede partir, se explica en el PR y sube un nivel.
- **Config, variables de entorno y secretos son mínimo nivel 3.**
- **Un PR que mezcla niveles se divide**, salvo que partirlo no tenga sentido. En ese caso se explica en el PR y rige el nivel más alto.
- **Una carpeta o archivo nuevo que no está en el mapa se clasifica con Yaco antes de seguir.** Mientras tanto se trata como nivel 3. El agente avisa; no la clasifica solo.

## Mapa de paths

### Nivel 3: alto, con aprobación de otra persona

Lo irreversible: datos y migraciones (ítem 1) y seguridad (ítem 2) de [`politica-de-merges.md`](politica-de-merges.md).

- `supabase/migrations/**`
- `supabase/tests/**` (los tests de RLS son la red de seguridad de los permisos)
- `sql/schema/**`
- `supabase/config.toml` (auth, registro abierto, redirects)
- `front/src/proxy.ts`
- `front/src/lib/auth/**`
- `front/src/lib/supabase/**`
- `front/src/lib/audit/**`
- `front/src/app/(app)/perfil/actions.ts`, `front/src/app/(app)/perfil/contrasena/actions.ts`, `front/src/app/(app)/perfil/logout-action.ts`
- `front/src/app/(publico)/actions.ts`, `front/src/app/(publico)/recuperar/actions.ts`
- `front/.env.local.example`, `prototype/.env.example` (a confirmar), `.gitignore`, `front/.gitignore`
- `front/scripts/**` (el seed usa la clave de servicio)

**Exige:** todo lo del nivel 3 de [`politica-evidencia.md`](politica-evidencia.md), la etiqueta `revisión-previa`, el plan mostrado a Yaco antes de implementar cuando lo hace el agente, y **la aprobación de otra persona antes de mergear**.

### Nivel 3: alto, sin aprobación obligatoria

Entrega, entorno, contratos y config (ítems 3 a 6).

- `supabase/functions/**` (a confirmar)
- `front/package.json`, `front/package-lock.json`
- `front/next.config.ts`, `front/tsconfig.json`, `front/eslint.config.mjs`, `front/vitest.config.mts`, `front/postcss.config.mjs`, `front/playwright.config.ts`, `front/stryker.config.json`
- `.github/workflows/**`, `.github/CODEOWNERS`
- `.claude/settings.json`
- `prototype/docker-compose.yml` (a confirmar)

**Exige:** la misma evidencia del nivel 3, la etiqueta `revisión-previa` y el plan mostrado a Yaco si lo hace el agente. El autor lo mergea con la evidencia en el PR y avisa a la otra persona.

### Excepción por acuerdo técnico

Un cambio de nivel 3 con aprobación obligatoria puede mergearse sin la revisión de la otra persona si ambos acuerdan técnicamente que no hace falta. El acuerdo se anota en la descripción del PR: quién lo dio y por qué. No cambia el nivel ni la evidencia que exige.

### Nivel 2: medio

Cambio de comportamiento con un test que lo cubre.

- `front/src/lib/cotizar/**`, `front/src/lib/pendientes/**`, `front/src/lib/errores.ts`
- `front/src/lib/mercantil/**` (a confirmar)
- `front/src/app/**` (páginas, layouts y estados de carga), salvo lo que figura en nivel 3
- `front/src/components/cotizar/**`, `front/src/components/pendientes/**`, `front/src/components/auth/**` (a confirmar)
- `front/e2e/**`
- `supabase/seed.sql` (a confirmar), `supabase/templates/**` (a confirmar)
- `CLAUDE.md`, `front/CLAUDE.md`, `AGENTS.md`, `docs/politica-*.md`, `docs/RISK.md`, `docs/guia-*.md`, `docs/specs/**`, `docs/ADRs/**`, `.github/pull_request_template.md` (a confirmar: son solo documentos, pero fijan cómo trabajan el equipo y el agente)

**Exige:** la evidencia del nivel 2 de [`politica-evidencia.md`](politica-evidencia.md) (test que cubre el cambio, mapa criterio -> evidencia, «Qué NO se verificó»). Si toca un flujo crítico, el test E2E. Lo mergea una persona y la otra revisa después.

### Nivel 1: bajo

Documentos, textos y estilo, sin cambio de comportamiento.

- `front/src/components/ui/**`, `front/src/components/layout/**`, `front/src/app/globals.css`, `front/public/**`
- `front/README.md`, `README.md`, `docs/casos-de-uso/**` y el resto de `docs/**` que no figura arriba
- `prototype/**`, salvo `prototype/.env.example` y `prototype/docker-compose.yml`
- `APIS/**` (a confirmar: son documentos de las aseguradoras)
- `skills/**`, `.agents/**`, `.grok/**`

**Exige:** que quien abre el PR relea el diff completo y pasen los chequeos de [`politica-de-merges.md`](politica-de-merges.md). Lo mergea una persona.

## Qué hace el agente

Las reglas para el agente (clasificar antes de abrir el PR, avisar antes de implementar en nivel 3, nunca mergear ni tocar producción) están en la sección «Riesgo» de [`CLAUDE.md`](../CLAUDE.md). No se repiten acá.

## Historial de cambios

| Fecha | Cambio | Motivo |
|---|---|---|
| 2026-12-04 | Versión inicial, provisoria | Decidir el nivel de un PR por los paths que toca |
