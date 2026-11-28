## Qué incluye

<!-- 2-3 líneas. Una rebanada = un PR. -->

## Enlaces

- Ticket: ERP-
- Spec: `docs/specs/ERP-<n>-<slug>/spec.md`
- Plan / rebanada: `docs/specs/ERP-<n>-<slug>/plan.md` (rebanada #)

## Qué verifiqué

<!-- Criterios de aceptación (CA-n) recorridos y cómo. Si hay pantallas, prueba manual. -->

- [ ] `tsc`, `npm run lint`, `npm run test` y `npm run build` sin errores (en `front/`)
- [ ] Migraciones: `supabase db reset` y tests SQL (si aplica)
- [ ] Criterios de aceptación de la rebanada verificados
- [ ] Sin cambios fuera de la rebanada ni refactors no pedidos
- [ ] No se modificaron tests para que pasen (o se avisó y se explica abajo)
- [ ] Spec actualizada si el diseño cambió

## Tamaño

~<n> líneas de diff (máximo ~400, sin lockfiles ni generados). Si pasa, por qué:

## ¿Es crítico?

- [ ] No
- [ ] Sí, ítem: <!-- 1 datos · 2 seguridad · 3 contratos · 4 concurrencia · 5 entrega/entorno · 6 sin red de seguridad --> (etiqueta `revisión-previa` y aprobación de otro integrante antes de mergear)

## Para tener en cuenta
