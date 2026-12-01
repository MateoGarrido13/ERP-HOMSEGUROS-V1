# Plan: Cotizar: elegir ramo y seleccionar o crear cliente (ERP-87 y ERP-89)

| | |
|---|---|
| **Spec** | [`spec.md`](spec.md) (versión aprobada: 2026-11-30) |
| **US** | ERP-87 y ERP-89 |
| **Estado** | Borrador |
| **Autor** | Yaco10 con IA |
| **Revisor** | — |

## TL;DR

- Cuatro rebanadas (PR): 1) migración de `asegurado`, 2) base del flujo y ramo (ERP-87), 3) cliente existente, preseleccionado y próximo paso, 4) cliente nuevo con chequeo de documento.
- La rebanada 1 es **crítica** (ítems 1 y 2: cambio de esquema con normalización irreversible y política RLS nueva). Pide la revisión independiente sobre la migración escrita, antes del merge, y va sola en su PR.
- Las rebanadas 2 y 3 no dependen de la 1 si `ClientesRepo` arranca con una implementación de ejemplo; solo la 4 y el cambio a la implementación real necesitan la migración aplicada.
- Este plan va en PR aparte de la spec (la spec toca datos).
- Supuesto: el estado de Jira de ERP-87 y ERP-89 no se consultó al redactar; se confirma antes de arrancar (sección 2).
- Pendiente fuera del repo: retirar de Figma los frames obsoletos "Documento de otro productor" (spec 4.2); no bloquea el código.
- Sin preguntas abiertas en la spec; ninguna nueva surgió al planificar.

## 1. Resumen del enfoque

Primero los datos, porque la migración es lo más riesgoso y lo único difícil de deshacer; mientras se revisa, el front avanza contra una implementación de ejemplo de `ClientesRepo` (mismo patrón que `front/src/lib/pendientes/`). Después las pantallas de menor a mayor complejidad: ramo, cliente existente, y al final el formulario con validaciones y chequeo de unicidad, que es lo único que necesita la base real.

## 2. Antes de empezar

- [x] Spec en estado `Aprobada`, sin supuestos ni preguntas abiertas (2026-11-30).
- [ ] Confirmar en Jira el estado de ERP-87 y ERP-89 y que sus criterios coinciden con los CA de la spec (la spec dice que no se consultó Jira).
- [ ] Ramas, una por rebanada, desde `origin/main` (ver sección 3).
- [ ] Leer la guía de Next en `front/node_modules/next/dist/docs/` antes de escribir las rutas (CLAUDE.md).
- [ ] Spec de layout de escritorio (`ERP-sin-clave-layout-escritorio`) mergeada: se usa su punto de corte de 1024 px y el `app-shell`.
- [ ] SUP-11 (PostgreSQL 11 o posterior) y SUP-12 (`id_productor` = `auth.uid()`) ya verificados en la spec; reconfirmar SUP-11 contra la versión del proyecto antes de aplicar.

## 3. Rebanadas (PRs)

> Cada rebanada es un PR de máximo ~400 líneas de diff (sin lockfiles ni archivos generados), mergeable por sí solo, con su verificación. Una rama y un worktree por rebanada, desde `origin/main`.

| # | Rama | Tareas | Verificación | Depende de | Crítica (ítem) |
|---|---|---|---|---|---|
| 1 | `erp-89-migracion-asegurado` | T-1, T-2 | Prueba SQL en `supabase/tests/` sobre copia con datos; auditoría de duplicados en cada entorno; revisión independiente de la migración escrita | — | **sí** (1 datos, 2 permisos) |
| 2 | `erp-87-cotizar-ramo` | T-3, T-4, T-5 | `lint`, `typecheck`, `build`, tests de validaciones y estado; recorrido manual de CA-1 a CA-5, CA-19 a CA-21 | — | no |
| 3 | `erp-89-cliente-existente` | T-6, T-7 | Tests de `ClientesRepo` de ejemplo; recorrido de CA-11 a CA-14, CA-22, CA-23 | 2 | no |
| 4 | `erp-89-cliente-nuevo` | T-8, T-9, T-10 | Tests de validaciones y de chequeo; recorrido de CA-6 a CA-10, CA-15, CA-18; con la 1 aplicada, contra la base real | 3 y 1 (para la implementación real) | no |

Notas de orden:
- 1 y 2 tocan archivos distintos y pueden ir en paralelo (criterio de paralelizar specs).
- Si una rebanada pasa de ~400 líneas, se parte (la 4 es la candidata: formulario y chequeo en dos PR).
- La rebanada 1 va sola en su PR para que la revisión de migraciones la tome aislada.

## 4. Tareas

> Orden = orden de ejecución. Marcar `[x]` al terminar cada una.

### Fase 1 – Datos (rebanada 1)

- [ ] **T-1 – Escribir la migración de `asegurado`**
  - **Qué:** columnas `telefono`, `comentarios`, `activa` (con el truco `DEFAULT TRUE` → `SET DEFAULT FALSE`) y `localidad`; normalización de `numero_documento` (DNI y CUIT solo dígitos; demás tipos `btrim` y mayúsculas) solo en las filas que cambian; respaldo previo si hay formato mixto; auditoría de duplicados con `RAISE EXCEPTION` que lista ids; `CHECK` de formato `NOT VALID` y luego validado; `UNIQUE (id_productor, tipo_documento_sigla, numero_documento)`; política `asegurado_select_propio` con `(SELECT auth.uid()) = id_productor`, `REVOKE ALL` a `anon` y `authenticated` y `GRANT SELECT` a `authenticated`. Una sola transacción, orden y reversibilidad como en 4.3.b.3. Antes de aplicar: correr la auditoría de duplicados (solo lectura) en cada entorno.
  - **Archivos:** `supabase/migrations/<timestamp>_asegurado_cotizar.sql` (nuevo), `docs/sql/schema/schema.sql` (modificar)
  - **Depende de:** —
  - **Cubre:** CA-24, CA-25
  - **Verificación:** la migración corre limpia sobre una copia con datos de formato mixto y falla (sin cambios) si hay duplicados; `updated_at` de las filas sin cambios no se altera.

- [ ] **T-2 – Pruebas SQL de aislamiento y unicidad**
  - **Qué:** con el patrón de `perfil_rls.sql`: el productor A lee sus clientes y no los de B; `anon` no lee nada; dos productores cargan el mismo documento sin conflicto; segundo alta del mismo documento en el mismo productor falla; el `CHECK` rechaza "30.123.456" y DNI/CUIT de longitud incorrecta; `PASAPORTE` alfanumérico no se altera; sin cruce vía `avisos_del_productor()`.
  - **Archivos:** `supabase/tests/asegurado_cotizar_rls.sql` (nuevo)
  - **Depende de:** T-1
  - **Cubre:** CA-24, CA-25
  - **Verificación:** las pruebas corren y pasan; se repite la revisión independiente sobre T-1 y T-2 antes del merge (spec, sección Revisor).

### Fase 2 – Base del flujo y ramo (rebanada 2, ERP-87)

- [ ] **T-3 – Pestaña "Cotizar" y layout del flujo**
  - **Qué:** ítem "Cotizar" en `MENU_PAS` (no en `MENU_RED`); layout de `/cotizar` que provee el estado en memoria y redirige al rol de red a `/red`; redirección a `/cotizar` si se entra a `/cotizar/asegurado...` sin ramo.
  - **Archivos:** `front/src/components/layout/app-shell.tsx` (modificar), `front/src/app/(app)/cotizar/layout.tsx` (nuevo), `front/src/lib/cotizar/estado.ts` (nuevo)
  - **Depende de:** —
  - **Cubre:** CA-1, CA-19, CA-20
  - **Verificación:** test del estado (descarta al volver, sin almacenamiento persistente); manual: PAS ve la pestaña, rol de red no y es redirigido.

- [ ] **T-4 – Pantalla "Elegí la cobertura"**
  - **Qué:** 8 ramos; solo Automotor habilitado, los otros 7 grisados con "Próximamente" sin acción; al elegir Automotor se guarda el ramo y se va a "Datos del asegurado". Textos y estados según 4.2 y Figma.
  - **Archivos:** `front/src/app/(app)/cotizar/page.tsx`, `front/src/components/cotizar/selector-ramo.tsx` (nuevos)
  - **Depende de:** T-3
  - **Cubre:** CA-2, CA-3, CA-4 (parte ramo)
  - **Verificación:** test de componente de ramos habilitados y no habilitados; manual contra Figma mobile y escritorio.

- [ ] **T-5 – "Datos del asegurado" (pregunta inicial)**
  - **Qué:** chip del ramo, "¿A quién querés asegurar?" con "Nuevo cliente" y "Cliente existente"; "Volver" descarta la cotización.
  - **Archivos:** `front/src/app/(app)/cotizar/asegurado/page.tsx`, `front/src/components/cotizar/opcion-asegurado.tsx` (nuevos)
  - **Depende de:** T-4
  - **Cubre:** CA-4, CA-5, CA-21
  - **Verificación:** manual a 390, 768, 1024 y 1440 px sin scroll horizontal; `lint`, `typecheck`, `build`.

### Fase 3 – Cliente existente (rebanada 3)

- [ ] **T-6 – `ClientesRepo` con implementación de ejemplo**
  - **Qué:** interfaz `ClientesRepo` (`listarClientesDelProductor`, `obtenerCliente`, `buscarPorDocumentoEnMiCartera`), implementación de ejemplo con datos sintéticos y `index.ts` como punto único. La implementación Supabase queda para la rebanada 4.
  - **Archivos:** `front/src/lib/cotizar/clientes.ts`, `clientes.ejemplo.ts`, `index.ts` (nuevos)
  - **Depende de:** —
  - **Cubre:** CA-11 (datos), CA-14 (datos)
  - **Verificación:** tests de la implementación de ejemplo; ningún import del SDK de Supabase fuera de la implementación (grep).

- [ ] **T-7 – "Elegí el cliente", preseleccionado y próximo paso**
  - **Qué:** lista con nombre, ramo o cantidad de pólizas y localidad (solo el ramo si no hay); estado vacío con "Nuevo cliente"; "Cambiar a cliente nuevo"; al elegir se cargan nombre, email, teléfono y documento sin modificar al cliente; contrato del cliente preseleccionado ("Confirmar cliente", "Elegir otro cliente"); pantalla provisoria de próximo paso con "Volver".
  - **Archivos:** `front/src/app/(app)/cotizar/asegurado/existente/page.tsx`, `front/src/app/(app)/cotizar/proximo-paso/page.tsx`, `front/src/components/cotizar/lista-clientes.tsx`, `cliente-preseleccionado.tsx`, `proximo-paso.tsx` (nuevos)
  - **Depende de:** T-5, T-6
  - **Cubre:** CA-11, CA-12, CA-13, CA-14, CA-22, CA-23
  - **Verificación:** tests de la lista y del estado vacío; manual contra Figma.

### Fase 4 – Cliente nuevo (rebanada 4)

- [ ] **T-8 – Validaciones del formulario**
  - **Qué:** documento por tipo (DNI 7 u 8 dígitos, CUIT 11), razón social de 2 o más caracteres, email, teléfono de 8 o más números, obligatorios; cambio DNI ↔ CUIT conserva el resto y revalida.
  - **Archivos:** `front/src/lib/cotizar/validaciones.ts` y su test (nuevos)
  - **Depende de:** —
  - **Cubre:** CA-7, CA-8
  - **Verificación:** tests unitarios con los casos de la spec (incluido "30.123.456" normalizado).

- [ ] **T-9 – Formulario "Nuevo cliente" y aviso de documento duplicado**
  - **Qué:** campos y variante CUIT; "Cotizar ahora" valida, consulta `buscarPorDocumentoEnMiCartera`, y asocia sin escribir en base; si hay coincidencia en el mismo PAS (también `activa=false`) muestra el aviso con "Usar este cliente" / "Corregir documento"; falla de la consulta no avanza y permite reintentar; botón deshabilitado durante el envío; "Volver" descarta.
  - **Archivos:** `front/src/app/(app)/cotizar/asegurado/nuevo/page.tsx`, `front/src/components/cotizar/formulario-cliente.tsx`, `aviso-documento.tsx` (nuevos)
  - **Depende de:** T-7, T-8
  - **Cubre:** CA-6, CA-9, CA-10, CA-15, CA-18
  - **Verificación:** tests de componente (inválidos, duplicado, error de consulta, doble envío); manual contra Figma.

- [ ] **T-10 – Implementación Supabase de `ClientesRepo`**
  - **Qué:** implementación real con la política nueva; el PAS lee solo lo suyo; el documento se normaliza antes de comparar; se activa en `index.ts`. Requiere la rebanada 1 aplicada.
  - **Archivos:** `front/src/lib/cotizar/clientes.supabase.ts` (nuevo), `front/src/lib/cotizar/index.ts` (modificar)
  - **Depende de:** T-9 y rebanada 1 aplicada
  - **Cubre:** CA-11, CA-15, CA-25 (de punta a punta)
  - **Verificación:** con dos PAS de prueba, cada uno ve solo sus clientes y puede cargar el mismo documento; el SDK solo se importa en esta implementación.

## 5. Trazabilidad con la spec

| Criterio de la spec | Tareas |
|---|---|
| CA-1 | T-3 |
| CA-2, CA-3 | T-4 |
| CA-4 | T-4, T-5 |
| CA-5 | T-5 |
| CA-6 | T-9 |
| CA-7, CA-8 | T-8, T-9 |
| CA-9, CA-10 | T-9 |
| CA-11 | T-6, T-7, T-10 |
| CA-12, CA-13 | T-7 |
| CA-14 | T-6, T-7 |
| CA-15 | T-9, T-10 |
| CA-16, CA-17 | retirados (PA-11) |
| CA-18 | T-9 |
| CA-19, CA-20 | T-3 |
| CA-21 | T-5, y recorrido en cada pantalla nueva |
| CA-22, CA-23 | T-7 |
| CA-24 | T-1, T-2 |
| CA-25 | T-1, T-2, T-10 |

## 6. Riesgos y puntos de atención

| Riesgo | Mitigación / cómo detectarlo |
|---|---|
| La normalización del documento es irreversible y podría chocar con datos existentes | Auditoría de duplicados de solo lectura en cada entorno antes de aplicar; respaldo en tabla temporal si hay formato mixto; probar sobre copia con datos |
| `CREATE UNIQUE INDEX` sin `CONCURRENTLY` bloquea escrituras un momento | Aceptado en la spec (escrituras solo de admin, tabla chica); se aplica fuera de horario |
| Política de lectura nueva mal acotada deja ver clientes de otro productor | Pruebas SQL de T-2 y segunda revisión independiente sobre la migración escrita |
| Carrera: dos altas simultáneas del mismo documento en un PAS | La base rechaza la segunda; el error de unicidad se trata como "Ya tenés un cliente con este documento" (CA-15) |
| Cambiar `app-shell` afecta otras pantallas | Solo se agrega un ítem a `MENU_PAS`; revisar los usos y recorrer las pestañas existentes |
| El front avanza con datos de ejemplo y diverge de la base real | T-10 conecta la implementación real y se prueba con dos PAS antes de dar por cerrada la 4 |
| Figma conserva frames obsoletos de "Documento de otro productor" | Retirarlos antes de la rebanada 4; no cambia el código |

## 7. Validación final

- [ ] `npm run lint` sin errores
- [ ] `npm run build` pasa
- [ ] `typecheck` y tests pasan
- [ ] Todos los criterios de aceptación de la spec recorridos y marcados
- [ ] Spec actualizada si el diseño cambió durante la implementación
- [ ] Jira: ERP-87 y ERP-89 con lo verificado en la descripción y los estados al día
- [ ] PR abierto y revisado por <persona> (uno por rebanada)
- [ ] Tras el merge de cada rebanada: worktree y rama eliminados (con confirmación)

## 8. Bitácora de ejecución

| Fecha | Tarea | Nota |
|---|---|---|
| 2026-12-01 | — | Plan redactado como borrador a partir de la spec aprobada |
