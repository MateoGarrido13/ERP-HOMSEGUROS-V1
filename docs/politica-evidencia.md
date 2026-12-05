# Política de evidencia

| | |
|---|---|
| **Estado** | Provisoria: vigente hasta hablarla con el resto del equipo |
| **Acordada** | 2026-12-04 (Yaco10) |
| **Autor** | Yaco10 con IA |
| **Complementa** | [`RISK.md`](RISK.md) (qué paths son de cada nivel), [`politica-de-merges.md`](politica-de-merges.md) (cuándo se mergea) y [`politica-jira.md`](politica-jira.md) (cómo se registra el trabajo) |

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

- **Nivel 3:** cualquier ítem crítico de la [política de merges](politica-de-merges.md) (1 a 6), más pagos y datos de usuarios. Es lo mismo que «crítico» y lleva la etiqueta `revisión-previa`.
- **Nivel 2:** cambio de comportamiento sin ítem crítico, con un test que lo cubre.
- **Nivel 1:** documentos, textos y estilo, sin cambio de comportamiento.

El nivel de un PR es el más alto de los paths que toca, según el mapa de [`RISK.md`](RISK.md). Un PR de solo documentos es nivel 1, salvo los que fijan reglas del equipo o del agente (ahí rige `RISK.md`): el mapa criterio -> prueba no aplica y «Qué NO se verificó» se completa igual.

## Nivel 3: evidencia extra

- **Mutation testing** con Stryker (`npm run mutation`). El puntaje no puede bajar del umbral `thresholds.break` de `front/stryker.config.json` (60 %). El 2026-12-04 midió entre 64,8 % y 65,9 % sobre `src/lib/auth/`; varía de una corrida a otra, por eso el umbral queda por debajo.
- **Reporte de seguridad** con CodeQL (`.github/workflows/codeql.yml`). Corre en cada PR y los hallazgos quedan en la pestaña Security de GitHub.
- Dry-run de la migración, si aplica.

## Quién verifica

El merge lo decide siempre una persona; el agente deja el PR abierto y no mergea. En nivel 1 y 2 no se espera aprobación previa, y quien revisa después lee primero «Qué NO se verificó». En nivel 3, la aprobación previa de otra persona es obligatoria en los ítems 1 y 2 de la política de merges, con excepción por acuerdo técnico anotado en el PR (ver [`RISK.md`](RISK.md)).

## Pruebas E2E

Las pruebas E2E se escriben con Playwright (`npm run e2e`, carpeta `front/e2e/`) y recorren el flujo en un navegador real, en escritorio y mobile. La configuración guarda trace, video y captura de cada test.

**Flujos críticos.** Son los que, si se rompen, dejan a una persona sin poder trabajar o exponen datos:

- Iniciar sesión.
- Cerrar sesión.
- Recuperar o cambiar la contraseña.
- Todo flujo que lea o escriba datos de clientes o pólizas.

**Cuándo un PR necesita E2E.** Cuando es de nivel 2 o 3 y toca un flujo crítico. El PR agrega o actualiza el test E2E de ese flujo, y el mapa criterio -> evidencia lo enlaza. Un PR que no toca un flujo crítico lleva sus tests normales y no necesita E2E.

La lista de flujos críticos se amplía cuando se acuerda, con un PR de documentos.

## Qué queda por decidir

- **Primer test E2E.** `front/e2e/` está vacío, así que la configuración de Playwright todavía no se probó con un test real. El primero llega con la primera feature que toque un flujo crítico.
- **CI y Playwright.** El CI (`.github/workflows/ci.yml`) no corre `npm run e2e` ni sube el reporte, el video y el trace como artefactos. Se agrega cuando exista el primer test.
- **CI y mutation testing.** `npm run mutation` corre a mano. Falta decidir si el CI lo corre en los PR de nivel 3.
- **Protección de rama.** Exigir el check `front` para mergear a `main` es una regla de GitHub que necesita permisos de administrador del repo. Hasta que se active, el check avisa pero no bloquea.
