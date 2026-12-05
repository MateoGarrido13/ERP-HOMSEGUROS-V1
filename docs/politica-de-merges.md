# Política de merges a `main`

| | |
|---|---|
| **Estado** | Provisoria: vigente hasta hablarla con el resto del equipo |
| **Acordada** | 2026-11-26 (Yaco10) |
| **Autor** | Yaco10 con IA |
| **Complementa** | [`guia-spec-driven.md`](guia-spec-driven.md), [`politica-evidencia.md`](politica-evidencia.md) (qué cuenta como evidencia) y [`RISK.md`](RISK.md) (qué paths son de cada nivel) |

## Por qué existe

Esperar la aprobación de otra persona antes de mergear frena el avance (`main` no se mueve hasta que revisa) y suma trabajo a quien revisa. Esta política fija, por ahora, un camino que permite avanzar sin esperar y que mantiene la visibilidad del equipo.

## Regla vigente: revisión después del merge (salvo cambios críticos)

1. **Cada trabajo va en su rama y entra por Pull Request.** No se hace push directo a `main`.
2. **El merge lo decide siempre una persona.** El agente (Claude) deja el PR abierto y nunca mergea. Cuando se cumplen los chequeos de la sección siguiente, una persona lo mergea sin esperar la aprobación previa de otra, **salvo que el cambio exija revisión previa** (ver «Cambios críticos: revisión previa obligatoria»).
3. **Se mergea con merge commit**, no con squash, para conservar el historial por historia o por feature.
4. **El PR lleva la descripción de la plantilla**, con la evidencia que exige la [política de evidencia](politica-evidencia.md): nivel de riesgo, mapa criterio -> evidencia y «Qué NO se verificó». Con eso, leerlo lleva minutos.
5. **Después del merge se avisa al resto del equipo** con el enlace al PR. La revisión es posterior y opcional en tiempo: cuando la persona pueda, lo lee. Si encuentra algo, se corrige con un commit nuevo en una rama nueva.

## Chequeos antes de mergear

La evidencia tiene que ser reproducible: un comando que otra persona pueda correr o un artefacto del CI. Un texto escrito a mano no cuenta (ver [`politica-evidencia.md`](politica-evidencia.md)).

Mientras el repo no tenga CI, los comandos se corren a mano en la rama del PR y su salida se pega en el PR. Cuando el CI exista, su check en verde es obligatorio para mergear (regla de rama protegida en GitHub).

- [ ] `npm run typecheck`, `npm run test`, `npm run lint` y `npm run build` sin errores (en `front/`).
- [ ] Si hay migraciones: `supabase db reset` aplica todo en orden y pasan los tests SQL de `supabase/tests/`.
- [ ] Si hay pantallas: la evidencia reproducible de los criterios de aceptación de la spec (un test o un artefacto con captura, video o trace). La prueba manual en el navegador complementa y no reemplaza, y va con captura.
- [ ] El PR no tiene choques con `main` (GitHub lo muestra como mergeable).
- [ ] Si el PR modifica o debilita un test existente, tiene la aprobación de otra persona, aunque no sea crítico.
- [ ] Si el cambio exige revisión previa (ítems 1 y 2 de la sección siguiente), además de la revisión independiente (por ejemplo la de Gentle AI) tiene la aprobación de otro integrante, y los hallazgos críticos están corregidos.

## Specs y planes: aprobación previa

Los PR de **spec** y de **plan** (solo documentos) no se mergean sin la aprobación previa de otra persona, aunque no toquen ninguno de los ítems críticos. Un error de diseño que se descubre después del merge cuesta mucho más que uno de código. La regla de «revisión después del merge» queda para los PR de código no críticos.

## Tamaño de los PR

- Un PR de código tiene **máximo ~400 líneas de diff** (sin lockfiles ni archivos generados) y se puede mergear por sí solo. El plan define las rebanadas.
- Si una rebanada no entra en ~400 líneas, se parte; si no se puede partir con sentido, se explica en el PR por qué.
- El PR lleva la descripción de la plantilla (`.github/pull_request_template.md`): ticket, spec, plan, qué se verificó y, si aplica, el ítem crítico.

## Cambios críticos: revisión previa obligatoria

Un PR es **crítico** si toca alguno de estos ítems (los mismos de alto riesgo de la política de Jira):

1. **Datos o efectos irreversibles:** migraciones, cambio o borrado de datos guardados, cambios de formato persistido.
2. **Seguridad:** autenticación, permisos, credenciales, secretos, guardas.
3. **Contratos que otros consumen:** cambiar o quitar una API pública, flags de CLI, formatos de configuración o exports publicados.
4. **Concurrencia:** locks, condiciones de carrera, orden de operaciones asíncronas.
5. **Entrega o entorno:** instaladores, release, CI, deploy, dependencias.
6. **Sin red de seguridad:** no hay un test que detecte una regresión en lo que cambia.

Un PR crítico es de **nivel 3** de la [política de evidencia](politica-evidencia.md). También lo es el que toca pagos o datos de usuarios. Además de lo de esta sección, el nivel 3 lleva la evidencia extra que fija esa política (mutation testing y reporte de seguridad).

Para estos PR:

- **Ítems 1 y 2 (datos y seguridad): no se mergea sin la aprobación de otro integrante del equipo.** Mientras tanto el PR espera; el resto de los PR sigue la regla general.
- **Ítems 3 a 6: no hace falta la aprobación previa.** El autor mergea con la evidencia del nivel 3 en el PR y avisa a la otra persona.
- **Acuerdo técnico:** un cambio de los ítems 1 y 2 puede mergearse sin la revisión de la otra persona si ambos lo acuerdan. El acuerdo se anota en el PR, con quién lo dio y por qué.
- Quien abre el PR lo marca con la etiqueta `revisión-previa` (en los seis ítems) y avisa al revisor, para que sepa cuáles mirar primero.
- La descripción del PR indica qué ítem de la lista lo hace crítico. Los paths de cada nivel están en [`RISK.md`](RISK.md).
- Si hay duda de si un cambio es crítico, se trata como crítico.
- La aprobación la da una persona; una revisión automática no la reemplaza, y tampoco reemplaza la evidencia del nivel 3.
- Mientras espera, se puede seguir trabajando en ramas que no dependan de ese PR (ver «Cuándo usar una rama de integración»).

## Lo que no cambia de la guía spec-driven

- **No se implementa sin spec aprobada** cuando la guía la exige, y sin plan aprobado si el trabajo tiene más de unas tres tareas.
- **Un PR no mezcla una spec nueva con su implementación:** primero se mergea la spec aprobada y después viene el código.
- **La spec manda sobre el código:** si divergen, se actualiza una de las dos en el mismo PR.
- En el encabezado de la spec o el plan se anota quién los aprobó, sin afirmar que lo revisó otra persona si no fue así.

## Limpieza tras el merge

Una vez mergeado el PR se avisa para eliminar su worktree y su rama (local y remota). Se borran solo con confirmación.

## Cuándo usar una rama de integración

- **Specs implementadas en paralelo:** cada una en su rama, más una rama extra de integración donde se juntan, se resuelven los choques y se prueba. Cuando está bien, un solo PR de la integración a `main`. Esa rama es descartable.
- **Specs implementadas de a una (secuencial):** no hace falta rama extra; cada spec va a `main` y la siguiente parte de ese `main`.
- **Paralelo solo si las specs tocan archivos distintos.** Si comparten archivos o una depende de otra, conviene secuencial.

## Para hablar con el equipo

Esta política se revisa cuando se hable con el resto del equipo. Alternativas que quedaron planteadas:

- **Revisión previa con plazo acordado:** quien revisa tiene, por ejemplo, 24 horas; si no contesta, se mergea.
- **PRs apilados:** se sigue trabajando sin esperar, abriendo el siguiente PR contra la rama anterior en vez de `main`; implica reacomodar si se piden cambios.
- **Revisión previa solo para lo difícil de deshacer:** ya incorporada para los ítems 1 y 2 (ver arriba); queda por acordar si las specs también entran.

## Historial de cambios

| Fecha | Cambio | Motivo |
|---|---|---|
| 2026-11-26 | Versión inicial, provisoria | Avanzar sin esperar revisión previa hasta hablarlo con el equipo |
| 2026-11-26 | Revisión previa obligatoria para cambios críticos | La versión inicial permitía mergear sin que nadie viera cambios de datos, permisos o autenticación |
| 2026-11-28 | Aprobación previa para specs y planes; tamaño máximo de PR; limpieza tras el merge; plantilla de PR | Hacer los PR más revisables y no dejar ramas ni worktrees viejos |
| 2026-12-04 | El merge lo decide siempre una persona y el agente nunca mergea (se quita «quien abre el PR lo mergea»); la aprobación previa es obligatoria solo en los ítems 1 y 2, con excepción por acuerdo técnico; mapa de paths en `RISK.md` | Son dos personas, y la aprobación de otra vale donde el error no se deshace |
| 2026-12-04 | Evidencia reproducible en lugar de prueba manual; check del CI obligatorio cuando exista; nivel 3 igual a crítico; aprobación para PR que tocan tests existentes | Alinear con la política de evidencia |
