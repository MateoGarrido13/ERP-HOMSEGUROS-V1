# Política de evidencia

| | |
|---|---|
| **Estado** | Provisoria: vigente hasta hablarla con el resto del equipo |
| **Acordada** | 2026-12-04 (Yaco10) |
| **Autor** | Yaco10 con IA |
| **Complementa** | [`politica-de-merges.md`](politica-de-merges.md) (cuándo se mergea) y [`politica-jira.md`](politica-jira.md) (cómo se registra el trabajo) |

## Por qué existe

Hoy un PR dice «prueba manual en el navegador» y no deja nada que otra persona pueda volver a correr o mirar. Esta política fija qué cuenta como evidencia de que un cambio funciona. Vale para las personas y para el agente (Claude).

## Reglas

- Todo PR explica cómo se verificó. La evidencia tiene que ser reproducible: un comando que yo pueda correr o un artefacto del CI. Lo que escribas vos como texto no cuenta como evidencia.
- Cada PR declara su nivel de riesgo (1, 2 o 3). Si dudás, subí al más alto.
- Cada criterio de aceptación del ticket tiene una fila en el mapa criterio -> prueba. Si un criterio no se pudo probar, decilo.
- Todo PR incluye "Qué NO se verificó". No lo dejes vacío.
- En bugs, mostrá primero el test que falla (rojo) y después el arreglo (verde).
- Nunca modifiques ni debilites tests existentes para que pasen sin avisarme. Si un PR toca tests existentes, marcalo.
- Los tests se derivan de los criterios de aceptación, no de tu implementación.
- Nivel 3 (auth, permisos, pagos, migraciones, secretos, datos de usuarios, lo irreversible): además dry-run de la migración si aplica, reporte de seguridad y mutation testing de la lógica tocada.

## Niveles de riesgo

- **Nivel 3:** cualquier ítem crítico de la [política de merges](politica-de-merges.md) (1 a 6), más pagos y datos de usuarios. Es lo mismo que «¿Es crítico? Sí» y lleva la etiqueta `revisión-previa`.
- **Nivel 2:** cambio de comportamiento sin ítem crítico, con un test que lo cubre.
- **Nivel 1:** documentos, textos y estilo, sin cambio de comportamiento.

Un PR de solo documentos es nivel 1: el mapa criterio -> prueba no aplica y «Qué NO se verificó» se completa igual.

## Nivel 3: evidencia extra

- **Mutation testing** con Stryker (`npm run mutation`). El puntaje no puede bajar del umbral `thresholds.break` de `front/stryker.config.json` (60 %). El 2026-12-04 midió entre 64,8 % y 65,9 % sobre `src/lib/auth/`; varía de una corrida a otra, por eso el umbral queda por debajo.
- **Reporte de seguridad** con CodeQL, cuando esté configurado.
- Dry-run de la migración, si aplica.

## Quién verifica

En nivel 1 y 2, quien abre el PR lo mergea y quien revisa después lee primero «Qué NO se verificó». El nivel 3 sigue con revisión previa de otra persona.

## Qué queda por decidir

- **CI.** El repo no tiene `.github/workflows/`, así que «artefacto del CI» todavía no existe. Hasta que haya CI, la evidencia reproducible es un comando que se corre a mano y su salida pegada en el PR.
- **Playwright para E2E**, con video y trace como artefactos del CI, sujeto a los flujos críticos que se marquen.
- **CodeQL.** El repo es público, así que se puede usar. Falta configurar el workflow.
