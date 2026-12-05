## Qué cambia y por qué

<!-- 2-3 líneas. Una rebanada = un PR. -->

## Enlaces

- Ticket: ERP-
- Spec: `docs/specs/ERP-<n>-<slug>/spec.md`
- Plan / rebanada: `docs/specs/ERP-<n>-<slug>/plan.md` (rebanada #)

## Nivel de riesgo

<!-- Política: docs/politica-evidencia.md. Si dudás, el más alto. -->

- [ ] 1
- [ ] 2
- [ ] 3

## Mapa criterio -> evidencia

<!-- Una fila por criterio de aceptación del ticket. Si un criterio no se pudo probar, escribilo en la fila. -->

| Criterio | Prueba (archivo y nombre del test, o comando) | Resultado |
|---|---|---|
| CA-1 | | |

## Evidencia

<!-- Reproducible: un comando que otra persona pueda correr o un artefacto del CI. El texto escrito a mano no cuenta. -->

- Run del CI:
- Comando para reproducir:
- Captura, video o trace (si hay pantallas):
- Antes y después (en bugs, primero el test en rojo y después en verde):
- Dry-run de la migración (si aplica):
- Reporte de seguridad y mutation testing (nivel 3):

## Qué NO se verificó

<!-- No se deja vacío. Si se verificó todo, decir qué se intentó y no encontró nada. -->

## Tests existentes modificados

<!-- Lista de archivos de test existentes que toca este PR y por qué. Si ninguno, escribir «Ninguno». -->

## Chequeos

- [ ] `tsc`, `npm run lint`, `npm run test` y `npm run build` sin errores (en `front/`)
- [ ] Migraciones: `supabase db reset` y tests SQL (si aplica)
- [ ] Sin cambios fuera de la rebanada ni refactors no pedidos
- [ ] Spec actualizada si el diseño cambió

## Tamaño

~<n> líneas de diff (máximo ~400, sin lockfiles ni generados). Si pasa, por qué:

## ¿Es crítico?

- [ ] No
- [ ] Sí, ítem: <!-- 1 datos · 2 seguridad · 3 contratos · 4 concurrencia · 5 entrega/entorno · 6 sin red de seguridad --> (etiqueta `revisión-previa` y aprobación de otro integrante antes de mergear)

## Para tener en cuenta
