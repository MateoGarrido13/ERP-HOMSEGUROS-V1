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

## Qué queda por decidir

Esta primera rebanada deja escritas las reglas. Lo que sigue va en PR aparte:

- **Plantilla de PR.** Hoy `.github/pull_request_template.md` no tiene campos para nivel de riesgo, mapa criterio -> evidencia ni «Qué NO se verificó».
- **CI.** El repo no tiene `.github/workflows/`, así que «artefacto del CI» todavía no existe. Hasta que haya CI, la evidencia reproducible es un comando que se corre a mano. Tampoco existe el script `typecheck` en `front/`.
- **Choque con la política de merges.** `politica-de-merges.md` acepta hoy «prueba manual en el navegador» como chequeo. Esta política exige evidencia reproducible. Queda por alinear los dos documentos.
- **Niveles y ítems críticos.** Cómo se relacionan los niveles 1, 2 y 3 con los seis ítems críticos de la política de merges.
- **Herramientas del nivel 3.** Mutation testing y reporte de seguridad no tienen herramienta instalada en el repo. Hasta que se decida cuál, el PR de nivel 3 dice qué no se pudo correr en «Qué NO se verificó».
- **Playwright para E2E**, con video y trace como artefactos del CI, sujeto a los flujos críticos que se marquen.
